"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { pastCaseSchema } from "@/lib/validations";
import {
  buildSafePdfStoragePath,
  sanitizePlainText,
  validatePdfUpload,
} from "@/lib/utils/sanitize";
import type { ActionResult, PastCaseRow } from "@/types";

const CASE_DOCUMENTS_BUCKET = "case-documents";

/**
 * Handles creating or updating a past case along with validated server-side
 * PDF upload, replacement, or removal in Supabase Storage (`case-documents`).
 */
export async function savePastCaseAction(
  formData: FormData
): Promise<ActionResult<PastCaseRow>> {
  try {
    const admin = await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database connection unavailable." };
    }

    const idValue = formData.get("id")?.toString().trim() || undefined;
    const removePdf = formData.get("removePdf") === "true";

    const parsed = pastCaseSchema.safeParse({
      id: idValue,
      caseTitle: formData.get("caseTitle")?.toString() ?? "",
      caseNumber: formData.get("caseNumber")?.toString() ?? "",
      year: formData.get("year")?.toString() ?? "",
      courtName: formData.get("courtName")?.toString() ?? "",
      category: formData.get("category")?.toString() ?? "",
      summary: formData.get("summary")?.toString() ?? "",
      outcome: formData.get("outcome")?.toString() ?? "",
      isPublished: formData.get("isPublished") !== "false",
    });

    if (!parsed.success) {
      return {
        success: false,
        error: "Please correct the highlighted case fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    let existingCase: PastCaseRow | null = null;
    if (parsed.data.id) {
      const { data } = await supabase
        .from("past_cases")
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
          error: "PDF upload failed. Ensure the case-documents storage bucket is provisioned.",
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

    const payload = {
      case_title: sanitizePlainText(parsed.data.caseTitle),
      case_number: parsed.data.caseNumber
        ? sanitizePlainText(parsed.data.caseNumber)
        : null,
      year: parsed.data.year,
      court_name: parsed.data.courtName
        ? sanitizePlainText(parsed.data.courtName)
        : null,
      category: parsed.data.category
        ? sanitizePlainText(parsed.data.category)
        : null,
      summary: parsed.data.summary ? sanitizePlainText(parsed.data.summary) : null,
      outcome: parsed.data.outcome ? sanitizePlainText(parsed.data.outcome) : null,
      pdf_url: nextPdfUrl,
      pdf_storage_path: nextStoragePath,
      is_published: parsed.data.isPublished,
    };

    const result = parsed.data.id
      ? await supabase
          .from("past_cases")
          .update(payload)
          .eq("id", parsed.data.id)
          .select("*")
          .single()
      : await supabase
          .from("past_cases")
          .insert({
            ...payload,
            created_by: admin.userId,
          })
          .select("*")
          .single();

    if (result.error || !result.data) {
      // Clean up newly uploaded PDF if DB save failed
      if (nextStoragePath && nextStoragePath !== existingCase?.pdf_storage_path) {
        await supabase.storage
          .from(CASE_DOCUMENTS_BUCKET)
          .remove([nextStoragePath]);
      }
      return { success: false, error: "Failed to save case record." };
    }

    // Remove replaced or detached PDF from storage cleanly
    if (oldStoragePathToDelete) {
      await supabase.storage
        .from(CASE_DOCUMENTS_BUCKET)
        .remove([oldStoragePathToDelete]);
    }

    revalidatePath("/");
    revalidatePath("/cases");
    revalidatePath(`/cases/${result.data.id}`);
    revalidatePath("/admin");
    revalidatePath("/admin/cases");

    return { success: true, data: result.data };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to save case record." };
  }
}

export async function togglePastCasePublishAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { error } = await supabase
      .from("past_cases")
      .update({ is_published: isPublished })
      .eq("id", id);

    if (error) return { success: false, error: "Failed to update publish state." };

    revalidatePath("/");
    revalidatePath("/cases");
    revalidatePath("/admin");
    revalidatePath("/admin/cases");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to update publication state." };
  }
}

export async function deletePastCaseAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { data: existing } = await supabase
      .from("past_cases")
      .select("pdf_storage_path")
      .eq("id", id)
      .maybeSingle();

    const { error } = await supabase.from("past_cases").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete case record." };

    if (existing?.pdf_storage_path) {
      await supabase.storage
        .from(CASE_DOCUMENTS_BUCKET)
        .remove([existing.pdf_storage_path]);
    }

    revalidatePath("/");
    revalidatePath("/cases");
    revalidatePath("/admin");
    revalidatePath("/admin/cases");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete case record." };
  }
}
