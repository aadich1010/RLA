"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { trackedCaseAdminSchema, type TrackedCaseAdminInput } from "@/lib/validations";
import { getCourtByCode } from "@/config/courts";
import { normalizeCaseNumber } from "@/lib/utils/format";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import { fetchLiveCourtCase } from "@/lib/court-providers";
import type { ActionResult, TrackedCaseRow } from "@/types";

export async function saveTrackedCaseAction(
  input: TrackedCaseAdminInput
): Promise<ActionResult<TrackedCaseRow>> {
  try {
    const admin = await requireAdminApi();
    const parsed = trackedCaseAdminSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: "Please review the case tracking fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const courtDef = getCourtByCode(parsed.data.courtCode);
    const normalizedCaseNo = normalizeCaseNumber(parsed.data.caseNumber);

    // Manual clerk entry is explicitly marked source_type='manual' — never falsely labeled as live court data
    const payload = {
      court_code: parsed.data.courtCode,
      court_name: courtDef.name,
      case_number: normalizedCaseNo,
      case_year: parsed.data.caseYear,
      case_title: parsed.data.caseTitle ? sanitizePlainText(parsed.data.caseTitle) : null,
      petitioner_vs_respondent: parsed.data.petitionerVsRespondent
        ? sanitizePlainText(parsed.data.petitionerVsRespondent)
        : null,
      next_hearing_date: parsed.data.nextHearingDate
        ? sanitizePlainText(parsed.data.nextHearingDate)
        : null,
      bench_judge: parsed.data.benchJudge ? sanitizePlainText(parsed.data.benchJudge) : null,
      case_status: parsed.data.caseStatus ? sanitizePlainText(parsed.data.caseStatus) : null,
      source_type: "manual" as const,
      source_portal_url: parsed.data.sourcePortalUrl?.trim() || null,
      clerk_notes: parsed.data.clerkNotes ? sanitizePlainText(parsed.data.clerkNotes) : null,
      last_synced_at: new Date().toISOString(),
      updated_by: admin.userId,
    };

    const result = parsed.data.id
      ? await supabase
          .from("tracked_cases")
          .update(payload)
          .eq("id", parsed.data.id)
          .select("*")
          .single()
      : await supabase
          .from("tracked_cases")
          .upsert(payload, { onConflict: "court_code,case_number,case_year" })
          .select("*")
          .single();

    if (result.error || !result.data) {
      return {
        success: false,
        error:
          result.error?.code === "23505"
            ? "A tracked case with this court, case number, and year already exists."
            : "Failed to save tracked case record.",
      };
    }

    revalidatePath("/track-case");
    revalidatePath("/admin");
    revalidatePath("/admin/tracker");
    return { success: true, data: result.data };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to save tracked case." };
  }
}

export async function refreshTrackedCaseAction(
  id: string
): Promise<ActionResult<{ refreshedFromPortal: boolean; message: string }>> {
  try {
    const admin = await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { data: existing } = await supabase
      .from("tracked_cases")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Tracked case not found." };
    }

    const live = await fetchLiveCourtCase({
      court: existing.court_code,
      caseNumber: existing.case_number,
      year: existing.case_year,
    });

    if (live.success && live.data) {
      await supabase
        .from("tracked_cases")
        .update({
          case_title: live.data.caseTitle ?? existing.case_title,
          petitioner_vs_respondent:
            live.data.petitionerVsRespondent ?? existing.petitioner_vs_respondent,
          next_hearing_date: live.data.nextHearingDate ?? existing.next_hearing_date,
          bench_judge: live.data.benchJudge ?? existing.bench_judge,
          case_status: live.data.caseStatus ?? existing.case_status,
          source_type: "court_portal",
          source_portal_url: live.officialPortalUrl ?? existing.source_portal_url,
          last_synced_at: new Date().toISOString(),
          updated_by: admin.userId,
        })
        .eq("id", id);

      revalidatePath("/admin/tracker");
      revalidatePath("/track-case");
      return {
        success: true,
        data: {
          refreshedFromPortal: true,
          message: "Synchronized directly from configured public court portal.",
        },
      };
    }

    return {
      success: true,
      data: {
        refreshedFromPortal: false,
        message:
          live.reason === "disabled_by_config" || live.reason === "endpoint_unconfigured"
            ? "Live external court lookup is not enabled in server environment variables. Record remains clerk-maintained."
            : "External court portal did not return live HTML data (timeout, CAPTCHA, or unmatched record). Clerk-maintained values preserved.",
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to refresh tracked case." };
  }
}

export async function deleteTrackedCaseAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { error } = await supabase.from("tracked_cases").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete tracked case." };

    revalidatePath("/track-case");
    revalidatePath("/admin");
    revalidatePath("/admin/tracker");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete tracked case." };
  }
}
