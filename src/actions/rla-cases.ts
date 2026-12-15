"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { verifyAdminPassword } from "@/lib/auth/verify-password";
import { rlaCaseSchema } from "@/lib/validations";
import { getCourtCodeByName } from "@/config/courts";
import {
  buildSafePdfStoragePath,
  sanitizePlainText,
  validatePdfUpload,
} from "@/lib/utils/sanitize";
import { getLatestPreviousHearingDate } from "@/lib/utils/rla-case";
import type { ActionResult, RlaCaseRow } from "@/types";

const CASE_DOCUMENTS_BUCKET = "case-documents";

/**
 * Creates or updates an RLA Case record along with validated server-side
 * PDF attachment upload, replacement, or removal in Supabase Storage.
 */
export async function saveRlaCaseAction(
  formData: FormData
): Promise<ActionResult<RlaCaseRow>> {
  try {
    const admin = await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const idValue = formData.get("id")?.toString().trim() || undefined;
    const removePdf = formData.get("removePdf") === "true";

    const rawPreviousHearingDates = formData
      .getAll("previousHearingDates")
      .map((entry) => entry.toString());

    const parsed = rlaCaseSchema.safeParse({
      id: idValue,
      caseNumber: formData.get("caseNumber")?.toString() ?? "",
      petitionerName: formData.get("petitionerName")?.toString() ?? "",
      respondentName: formData.get("respondentName")?.toString() ?? "",
      petitionerBold: formData.get("petitionerBold") === "true",
      respondentBold: formData.get("respondentBold") === "true",
      referredByName: formData.get("referredByName")?.toString() ?? "",
      referredByPhone: formData.get("referredByPhone")?.toString() ?? "",
      courtName: formData.get("courtName")?.toString() ?? "",
      caseFor: formData.get("caseFor")?.toString() ?? "",
      previousHearingDate: formData.get("previousHearingDate")?.toString() ?? "",
      previousHearingDates: rawPreviousHearingDates,
      currentHearingDate: formData.get("currentHearingDate")?.toString() ?? "",
      nextHearingDate: formData.get("nextHearingDate")?.toString() ?? "",
      location: formData.get("location")?.toString() ?? "",
      year: formData.get("year")?.toString() ?? "",
      category: formData.get("category")?.toString() ?? "",
      summary: formData.get("summary")?.toString() ?? "",
      outcome: formData.get("outcome")?.toString() ?? "",
      isPublished: formData.get("isPublished") !== "false",
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const firstError =
        Object.values(fieldErrors).flat().find(Boolean) ??
        "Please review the RLA case fields.";
      return {
        success: false,
        error: firstError,
        fieldErrors,
      };
    }

    let existingCase: RlaCaseRow | null = null;
    if (parsed.data.id) {
      const { data } = await supabase
        .from("rla_cases")
        .select("*")
        .eq("id", parsed.data.id)
        .maybeSingle();
      existingCase = data;
    }

    let nextPdfUrl = existingCase?.pdf_url ?? null;
    let nextStoragePath = existingCase?.pdf_storage_path ?? null;
    let oldStoragePathToDelete: string | null = null;

    if (removePdf && existingCase?.pdf_storage_path) {
      oldStoragePathToDelete = existingCase.pdf_storage_path;
      nextPdfUrl = null;
      nextStoragePath = null;
    }

    const pdfEntry = formData.get("pdfFile");
    if (pdfEntry instanceof File && pdfEntry.size > 0) {
      const validation = await validatePdfUpload(pdfEntry);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      const storagePath = buildSafePdfStoragePath(pdfEntry.name);
      const { error: uploadError } = await supabase.storage
        .from(CASE_DOCUMENTS_BUCKET)
        .upload(storagePath, validation.buffer, {
          contentType: "application/pdf",
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        return {
          success: false,
          error:
            "PDF upload failed. Ensure the case-documents storage bucket is provisioned.",
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(CASE_DOCUMENTS_BUCKET).getPublicUrl(storagePath);

      if (existingCase?.pdf_storage_path) {
        oldStoragePathToDelete = existingCase.pdf_storage_path;
      }

      nextPdfUrl = publicUrl;
      nextStoragePath = storagePath;
    }

    const cleanPetitioner = parsed.data.petitionerName
      ? sanitizePlainText(parsed.data.petitionerName)
      : null;
    const cleanRespondent = parsed.data.respondentName
      ? sanitizePlainText(parsed.data.respondentName)
      : null;
    const cleanCaseNumber = parsed.data.caseNumber
      ? sanitizePlainText(parsed.data.caseNumber)
      : null;

    const formattedCaseTitle =
      cleanPetitioner && cleanRespondent
        ? `${cleanPetitioner} V/s ${cleanRespondent}`
        : cleanPetitioner || cleanRespondent || "";

    const cleanCourtName = parsed.data.courtName
      ? sanitizePlainText(parsed.data.courtName)
      : null;

    const cleanReferredByName = parsed.data.referredByName
      ? sanitizePlainText(parsed.data.referredByName)
      : null;
    const cleanReferredByPhone = parsed.data.referredByPhone
      ? sanitizePlainText(parsed.data.referredByPhone)
      : null;

    const resolvedPreviousDates =
      parsed.data.previousHearingDates.length > 0
        ? parsed.data.previousHearingDates
        : parsed.data.previousHearingDate
          ? [parsed.data.previousHearingDate]
          : [];

    const latestPreviousDate = getLatestPreviousHearingDate(resolvedPreviousDates);

    const payload = {
      case_title: formattedCaseTitle,
      petitioner_name: cleanPetitioner,
      respondent_name: cleanRespondent,
      petitioner_bold: parsed.data.petitionerBold,
      respondent_bold: parsed.data.respondentBold,
      petitioner_vs_respondent: formattedCaseTitle || null,
      referred_by_name: cleanReferredByName,
      referred_by_phone: cleanReferredByPhone,
      case_number: cleanCaseNumber,
      case_year: parsed.data.year,
      year: parsed.data.year,
      court_code: getCourtCodeByName(cleanCourtName),
      court_name: cleanCourtName,
      case_for: parsed.data.caseFor,
      previous_hearing_date: latestPreviousDate,
      previous_hearing_dates: resolvedPreviousDates,
      current_hearing_date: parsed.data.currentHearingDate,
      next_hearing_date: parsed.data.nextHearingDate,
      location: parsed.data.location
        ? sanitizePlainText(parsed.data.location)
        : null,
      category: parsed.data.category
        ? sanitizePlainText(parsed.data.category)
        : null,
      summary: parsed.data.summary ? sanitizePlainText(parsed.data.summary) : null,
      outcome: parsed.data.outcome ? sanitizePlainText(parsed.data.outcome) : null,
      pdf_url: nextPdfUrl,
      pdf_storage_path: nextStoragePath,
      is_published: parsed.data.isPublished,
      source_type: "manual" as const,
      updated_by: admin.userId,
    };

    const result = parsed.data.id
      ? await supabase
          .from("rla_cases")
          .update(payload)
          .eq("id", parsed.data.id)
          .select("*")
          .single()
      : await supabase
          .from("rla_cases")
          .insert({
            ...payload,
            created_by: admin.userId,
          })
          .select("*")
          .single();

    if (result.error || !result.data) {
      if (nextStoragePath && nextStoragePath !== existingCase?.pdf_storage_path) {
        await supabase.storage
          .from(CASE_DOCUMENTS_BUCKET)
          .remove([nextStoragePath]);
      }
      return { success: false, error: "Failed to save RLA case record." };
    }

    if (oldStoragePathToDelete) {
      await supabase.storage
        .from(CASE_DOCUMENTS_BUCKET)
        .remove([oldStoragePathToDelete]);
    }

    revalidatePath("/");
    revalidatePath("/track-case");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/rla-cases");
    revalidatePath("/admin");

    return { success: true, data: result.data };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to save RLA case." };
  }
}

export async function toggleRlaCasePublishAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { error } = await supabase
      .from("rla_cases")
      .update({ is_published: isPublished })
      .eq("id", id);

    if (error) {
      return { success: false, error: "Failed to update visibility state." };
    }

    revalidatePath("/");
    revalidatePath("/track-case");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/rla-cases");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to update visibility state." };
  }
}

export async function deleteRlaCaseAction(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    const valid = await verifyAdminPassword(admin.email, adminPassword);
    if (!valid) {
      return {
        success: false,
        error: "Incorrect administrator password. Delete cancelled.",
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { data: existing } = await supabase
      .from("rla_cases")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "RLA case not found." };
    }

    // Move full case snapshot to the Deleted Cases folder first
    const { error: archiveError } = await supabase.from("deleted_records").insert({
      source_table: "rla_cases",
      source_record_id: existing.id,
      serial_number: existing.serial_number,
      case_number: existing.case_number,
      title:
        existing.case_title ||
        existing.petitioner_vs_respondent ||
        (existing.case_number
          ? `Case ${existing.case_number}`
          : `Case ${existing.serial_number}`),
      court_name: existing.court_name,
      location: existing.location,
      record_data: existing as unknown as Record<string, unknown>,
      deleted_by: admin.userId,
      deleted_by_email: admin.email,
    });

    if (archiveError) {
      return {
        success: false,
        error: "Could not archive case to Deleted Cases folder. Delete cancelled.",
      };
    }

    const { error } = await supabase.from("rla_cases").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete RLA case." };

    revalidatePath("/");
    revalidatePath("/track-case");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/rla-cases");
    revalidatePath("/admin/deleted-cases");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete RLA case." };
  }
}
