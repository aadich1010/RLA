"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { verifyAdminPassword } from "@/lib/auth/verify-password";
import { getCourtCodeByName } from "@/config/courts";
import type {
  ActionResult,
  CaseForOption,
  CourtCode,
  InquiryStatus,
  TrackedCaseSourceType,
} from "@/types";

const CASE_DOCUMENTS_BUCKET = "case-documents";

/**
 * Verifies the logged-in administrator's password for sensitive actions
 * (Step 2 of the 3-step protected delete workflow).
 */
export async function verifyAdminPasswordAction(
  password: string
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    if (!password || password.length < 1) {
      return { success: false, error: "Please enter your administrator password." };
    }

    const valid = await verifyAdminPassword(admin.email, password);
    if (!valid) {
      return {
        success: false,
        error: "Incorrect administrator password. Access denied.",
      };
    }

    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to verify administrator password." };
  }
}

/**
 * Restores a record from the Deleted Cases folder back into its original table.
 */
export async function restoreDeletedRecordAction(
  deletedId: string
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { data: archived, error: fetchError } = await supabase
      .from("deleted_records")
      .select("*")
      .eq("id", deletedId)
      .maybeSingle();

    if (fetchError || !archived) {
      return { success: false, error: "Deleted record not found." };
    }

    const d = archived.record_data ?? {};
    const asStr = (key: string): string | null =>
      typeof d[key] === "string" && d[key].trim().length > 0 ? d[key] : null;
    const asBool = (key: string, fallback = true): boolean =>
      typeof d[key] === "boolean" ? d[key] : fallback;

    let restoreError: string | null = null;

    if (archived.source_table === "rla_cases") {
      const restoredCourtName = asStr("court_name");
      const { error } = await supabase.from("rla_cases").insert({
        court_code:
          getCourtCodeByName(restoredCourtName) ??
          (asStr("court_code") as CourtCode | null) ??
          null,
        court_name: restoredCourtName,
        case_number: asStr("case_number"),
        case_year: asStr("case_year") ?? asStr("year"),
        year: asStr("year") ?? asStr("case_year"),
        case_title: typeof d.case_title === "string" ? d.case_title : "",
        petitioner_name: asStr("petitioner_name"),
        respondent_name: asStr("respondent_name"),
        petitioner_vs_respondent: asStr("petitioner_vs_respondent"),
        location: asStr("location"),
        previous_hearing_date: asStr("previous_hearing_date"),
        current_hearing_date: asStr("current_hearing_date"),
        next_hearing_date: asStr("next_hearing_date"),
        case_for: (asStr("case_for") as CaseForOption | null) ?? null,
        category: asStr("category"),
        summary: asStr("summary"),
        outcome: asStr("outcome"),
        pdf_url: asStr("pdf_url"),
        pdf_storage_path: asStr("pdf_storage_path"),
        is_published: asBool("is_published", true),
        bench_judge: asStr("bench_judge"),
        case_status: asStr("case_status"),
        source_type: (asStr("source_type") as TrackedCaseSourceType | null) ?? "manual",
        source_portal_url: asStr("source_portal_url"),
        clerk_notes: asStr("clerk_notes"),
        created_by: admin.userId,
        updated_by: admin.userId,
      });
      if (error) restoreError = "Failed to restore RLA case.";
    } else if (archived.source_table === "past_cases") {
      const { error } = await supabase.from("past_cases").insert({
        case_title: typeof d.case_title === "string" ? d.case_title : "",
        petitioner_name: asStr("petitioner_name"),
        respondent_name: asStr("respondent_name"),
        case_number: asStr("case_number"),
        year: asStr("year"),
        court_name: asStr("court_name"),
        case_for: (asStr("case_for") as CaseForOption | null) ?? null,
        previous_hearing_date: asStr("previous_hearing_date"),
        current_hearing_date: asStr("current_hearing_date"),
        next_hearing_date: asStr("next_hearing_date"),
        location: asStr("location"),
        category: asStr("category"),
        summary: asStr("summary"),
        outcome: asStr("outcome"),
        pdf_url: asStr("pdf_url"),
        pdf_storage_path: asStr("pdf_storage_path"),
        is_published: asBool("is_published", true),
        created_by: admin.userId,
      });
      if (error) restoreError = "Failed to restore previous case.";
    } else if (archived.source_table === "tracked_cases") {
      const { error } = await supabase.from("tracked_cases").upsert(
        {
          court_code: (asStr("court_code") as CourtCode | null) ?? "LHC",
          court_name: asStr("court_name") ?? "Lahore High Court",
          case_number: asStr("case_number") ?? "0",
          case_year: asStr("case_year") ?? String(new Date().getFullYear()),
          case_title: asStr("case_title"),
          petitioner_vs_respondent: asStr("petitioner_vs_respondent"),
          next_hearing_date: asStr("next_hearing_date"),
          bench_judge: asStr("bench_judge"),
          case_status: asStr("case_status"),
          source_type:
            (asStr("source_type") as TrackedCaseSourceType | null) ?? "manual",
          source_portal_url: asStr("source_portal_url"),
          clerk_notes: asStr("clerk_notes"),
          last_synced_at: asStr("last_synced_at"),
          updated_by: admin.userId,
        },
        { onConflict: "court_code,case_number,case_year" }
      );
      if (error) restoreError = "Failed to restore tracked case.";
    } else if (archived.source_table === "inquiries") {
      const { error } = await supabase.from("inquiries").insert({
        full_name: asStr("full_name") ?? "Client",
        phone: asStr("phone") ?? "0000000",
        email: asStr("email"),
        practice_area: asStr("practice_area"),
        message: asStr("message") ?? "Restored consultation inquiry record.",
        status: (asStr("status") as InquiryStatus | null) ?? "pending",
        internal_notes: asStr("internal_notes"),
        reviewed_by: admin.userId,
      });
      if (error) restoreError = "Failed to restore inquiry.";
    } else if (archived.source_table === "legal_videos") {
      const { error } = await supabase.from("legal_videos").insert({
        title: asStr("title") ?? "Restored Video",
        youtube_url: asStr("youtube_url") ?? "",
        youtube_video_id: asStr("youtube_video_id") ?? "",
        category: asStr("category"),
        description: asStr("description"),
        is_published: asBool("is_published", true),
        created_by: admin.userId,
      });
      if (error) restoreError = "Failed to restore legal video.";
    }

    if (restoreError) {
      return { success: false, error: restoreError };
    }

    await supabase.from("deleted_records").delete().eq("id", deletedId);

    revalidatePath("/");
    revalidatePath("/cases");
    revalidatePath("/videos");
    revalidatePath("/track-case");
    revalidatePath("/admin");
    revalidatePath("/admin/rla-cases");
    revalidatePath("/admin/cases");
    revalidatePath("/admin/tracker");
    revalidatePath("/admin/inquiries");
    revalidatePath("/admin/videos");
    revalidatePath("/admin/deleted-cases");

    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to restore record." };
  }
}

/**
 * Permanently deletes an archived record from the Deleted Cases folder
 * after verifying the administrator's password server-side.
 */
export async function permanentlyDeleteRecordAction(
  deletedId: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    const admin = await requireAdminApi();
    const valid = await verifyAdminPassword(admin.email, adminPassword);
    if (!valid) {
      return {
        success: false,
        error: "Incorrect administrator password. Permanent delete cancelled.",
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { data: existing } = await supabase
      .from("deleted_records")
      .select("record_data")
      .eq("id", deletedId)
      .maybeSingle();

    const { error } = await supabase
      .from("deleted_records")
      .delete()
      .eq("id", deletedId);

    if (error) {
      return { success: false, error: "Failed to permanently delete record." };
    }

    const pdfPath =
      existing?.record_data &&
      typeof existing.record_data.pdf_storage_path === "string"
        ? existing.record_data.pdf_storage_path
        : null;

    if (pdfPath) {
      await supabase.storage.from(CASE_DOCUMENTS_BUCKET).remove([pdfPath]);
    }

    revalidatePath("/admin/deleted-cases");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to permanently delete record." };
  }
}
