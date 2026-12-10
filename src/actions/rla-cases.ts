"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { trackedCaseAdminSchema, type TrackedCaseAdminInput } from "@/lib/validations";
import { getCourtByCode } from "@/config/courts";
import { parseCaseNumberAndYear } from "@/lib/utils/format";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import { fetchLiveCourtCase, getCourtAdapter } from "@/lib/court-providers";
import { dispatchCourtSyncJob } from "@/lib/court-providers/sync-queue";
import type {
  ActionResult,
  CourtCode,
  RlaCaseRow,
  TrackedCaseSourceType,
} from "@/types";

export interface RlaLiveFetchResult {
  found: boolean;
  reason: string;
  message: string;
  officialPortalUrl: string | null;
  parsedCaseNumber: string;
  parsedYear: string;
  details: {
    caseTitle: string | null;
    petitionerVsRespondent: string | null;
    nextHearingDate: string | null;
    benchJudge: string | null;
    caseStatus: string | null;
  } | null;
}

function buildCourtNotFoundMessage(params: {
  courtCode: CourtCode;
  courtName: string;
  caseNumber: string;
  caseYear: string;
  reason: string;
  runningOnVercel: boolean;
}): string {
  const { courtCode, courtName, caseNumber, caseYear, reason, runningOnVercel } = params;

  const isLhcCourt =
    courtCode === "LHC" ||
    courtCode === "LHC_MULTAN" ||
    courtCode === "LHC_RAWALPINDI";
  const isDistrictPunjabCourt =
    courtCode === "DSC_LHR" ||
    courtCode === "SESSION_COURT" ||
    courtCode === "CIVIL_COURT" ||
    courtCode === "DISTRICT_COURT" ||
    courtCode === "MODEL_TOWN_COURT" ||
    courtCode === "JUDICIAL_COMPLEX";
  const isCooperativeCourt =
    courtCode === "PCD_SECRETARY" ||
    courtCode === "RCS" ||
    courtCode === "DRCS" ||
    courtCode === "CRCS" ||
    courtCode === "ARCS";

  if (isLhcCourt) {
    if (reason === "timeout" || reason === "http_error" || reason === "captcha_or_blocked") {
      return runningOnVercel
        ? `${courtName} (data.lhc.gov.pk) requires a Pakistan IP. Start start-court-sync.bat on your Lahore chambers PC to enable live fetching here, or enter the details manually.`
        : `${courtName} portal did not respond in time (${reason}). Please retry or enter the details manually.`;
    }
    const benchHint =
      courtCode === "LHC_MULTAN"
        ? "Multan Bench (Last Hearing Status, Regular & Urgent Cause Lists)"
        : courtCode === "LHC_RAWALPINDI"
          ? "Rawalpindi Bench (Last Hearing Status, Regular & Urgent Cause Lists)"
          : "Last Hearing Status, Regular & Urgent Cause Lists across Lahore, Rawalpindi, Multan, and Bahawalpur benches";
    return `No matching case was returned by ${courtName} (${benchHint}) for ${caseNumber}/${caseYear}.`;
  }

  if (courtCode === "SCP") {
    if (reason === "captcha_or_blocked" || reason === "timeout" || reason === "http_error") {
      return runningOnVercel
        ? `Supreme Court of Pakistan (scp.gov.pk) blocks overseas datacenter IPs. Start start-court-sync.bat on your Lahore chambers PC to fetch live active cause-list details here, or enter details manually.`
        : `Supreme Court of Pakistan portal could not be reached (${reason}). Enter the details manually below.`;
    }
    return `Case ${caseNumber}/${caseYear} is not listed on the current active Supreme Court of Pakistan cause list. Enter the details manually below.`;
  }

  if (isDistrictPunjabCourt) {
    return `${courtName} (dsj.punjab.gov.pk) requires human CAPTCHA verification and does not permit automated fetching. Enter the case details manually below.`;
  }

  if (isCooperativeCourt) {
    return `${courtName} does not provide an automated public portal. Enter the case details manually below to save in RLA Cases.`;
  }

  return `No matching case was found on ${courtName} for ${caseNumber}/${caseYear}.`;
}

export async function fetchLiveRlaCaseDetailsAction(input: {
  courtCode: CourtCode;
  caseNumber: string;
  caseYear?: string;
}): Promise<ActionResult<RlaLiveFetchResult>> {
  try {
    const admin = await requireAdminApi();
    const rawNumber = input.caseNumber?.trim() ?? "";

    if (!rawNumber || rawNumber.length > 80) {
      return {
        success: false,
        error: "Please enter a valid case number (e.g., CM/1/71953/25 or 62386/26).",
      };
    }

    if (!/^[A-Za-z0-9\s/.-]+$/.test(rawNumber)) {
      return {
        success: false,
        error:
          "Case number may only contain letters, digits, hyphens, slashes, and dots.",
      };
    }

    const { caseNumber, caseYear } = parseCaseNumberAndYear(
      rawNumber,
      input.caseYear
    );
    const courtDef = getCourtByCode(input.courtCode);
    const adapter = getCourtAdapter(input.courtCode);
    const defaultPortalUrl = adapter.getOfficialPortalUrl();

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database unavailable." };
    }

    const runningOnVercel = Boolean(process.env.VERCEL);
    let live = runningOnVercel
      ? await dispatchCourtSyncJob(supabase, {
          courtCode: input.courtCode,
          caseNumber,
          caseYear,
          autoSave: false,
          requestedBy: admin.userId,
          officialPortalUrl: defaultPortalUrl,
          timeoutMs: 15000,
        })
      : null;

    if (!live) {
      live = await fetchLiveCourtCase({
        court: input.courtCode,
        caseNumber,
        year: caseYear,
      });
    }

    if (live.success && live.data) {
      const portalUrl = live.officialPortalUrl ?? defaultPortalUrl;
      return {
        success: true,
        data: {
          found: true,
          reason: live.reason,
          message: `Live details retrieved from ${courtDef.name}. Review and click Save RLA Case.`,
          officialPortalUrl: portalUrl,
          parsedCaseNumber: caseNumber,
          parsedYear: caseYear,
          details: {
            caseTitle: live.data.caseTitle,
            petitionerVsRespondent: live.data.petitionerVsRespondent,
            nextHearingDate: live.data.nextHearingDate,
            benchJudge: live.data.benchJudge,
            caseStatus: live.data.caseStatus,
          },
        },
      };
    }

    return {
      success: true,
      data: {
        found: false,
        reason: live.reason,
        message: buildCourtNotFoundMessage({
          courtCode: input.courtCode,
          courtName: courtDef.name,
          caseNumber,
          caseYear,
          reason: live.reason,
          runningOnVercel,
        }),
        officialPortalUrl: defaultPortalUrl,
        parsedCaseNumber: caseNumber,
        parsedYear: caseYear,
        details: null,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return {
      success: false,
      error: "Unable to query court portal at this moment.",
    };
  }
}

export async function saveRlaCaseAction(
  input: TrackedCaseAdminInput & { sourceType?: TrackedCaseSourceType }
): Promise<ActionResult<RlaCaseRow>> {
  try {
    const admin = await requireAdminApi();
    const parsed = trackedCaseAdminSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: "Please review the RLA case fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const courtDef = getCourtByCode(parsed.data.courtCode);
    const { caseNumber: normalizedCaseNo, caseYear: resolvedCaseYear } =
      parseCaseNumberAndYear(parsed.data.caseNumber, parsed.data.caseYear);

    const resolvedSourceType: TrackedCaseSourceType =
      input.sourceType === "court_portal" ? "court_portal" : "manual";

    const basePayload = {
      court_code: parsed.data.courtCode,
      court_name: courtDef.name,
      case_number: normalizedCaseNo,
      case_year: resolvedCaseYear,
      case_title: parsed.data.caseTitle ? sanitizePlainText(parsed.data.caseTitle) : null,
      petitioner_vs_respondent: parsed.data.petitionerVsRespondent
        ? sanitizePlainText(parsed.data.petitionerVsRespondent)
        : null,
      next_hearing_date: parsed.data.nextHearingDate
        ? sanitizePlainText(parsed.data.nextHearingDate)
        : null,
      bench_judge: parsed.data.benchJudge ? sanitizePlainText(parsed.data.benchJudge) : null,
      case_status: parsed.data.caseStatus ? sanitizePlainText(parsed.data.caseStatus) : null,
      source_type: resolvedSourceType,
      source_portal_url: parsed.data.sourcePortalUrl?.trim() || null,
      clerk_notes: parsed.data.clerkNotes ? sanitizePlainText(parsed.data.clerkNotes) : null,
      last_synced_at: new Date().toISOString(),
      updated_by: admin.userId,
    };

    const result = parsed.data.id
      ? await supabase
          .from("rla_cases")
          .update(basePayload)
          .eq("id", parsed.data.id)
          .select("*")
          .single()
      : await supabase
          .from("rla_cases")
          .upsert(
            {
              ...basePayload,
              created_by: admin.userId,
            },
            { onConflict: "court_code,case_number,case_year" }
          )
          .select("*")
          .single();

    if (result.error || !result.data) {
      return {
        success: false,
        error:
          result.error?.code === "23505"
            ? "An RLA case with this court, case number, and year already exists."
            : "Failed to save RLA case record.",
      };
    }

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

export async function refreshRlaCaseAction(
  id: string
): Promise<ActionResult<{ refreshedFromPortal: boolean; message: string }>> {
  try {
    const admin = await requireAdminApi();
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

    const adapter = getCourtAdapter(existing.court_code);
    const runningOnVercel = Boolean(process.env.VERCEL);

    let live = runningOnVercel
      ? await dispatchCourtSyncJob(supabase, {
          courtCode: existing.court_code,
          caseNumber: existing.case_number,
          caseYear: existing.case_year,
          autoSave: false,
          requestedBy: admin.userId,
          officialPortalUrl: adapter.getOfficialPortalUrl(),
          timeoutMs: 15000,
        })
      : null;

    if (!live) {
      live = await fetchLiveCourtCase({
        court: existing.court_code,
        caseNumber: existing.case_number,
        year: existing.case_year,
      });
    }

    if (live.success && live.data) {
      await supabase
        .from("rla_cases")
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

      revalidatePath("/admin/rla-cases");
      return {
        success: true,
        data: {
          refreshedFromPortal: true,
          message: `Synchronized live from ${existing.court_name} portal.`,
        },
      };
    }

    const isCloudBlocked =
      runningOnVercel &&
      (live.reason === "timeout" ||
        live.reason === "captcha_or_blocked" ||
        live.reason === "http_error");

    return {
      success: true,
      data: {
        refreshedFromPortal: false,
        message:
          live.reason === "disabled_by_config" || live.reason === "endpoint_unconfigured"
            ? `Automated live refresh is not available for ${existing.court_name}. Record remains clerk-maintained.`
            : isCloudBlocked
              ? "Pakistan court portals block overseas cloud servers like Vercel. Start start-court-sync.bat on your Lahore chambers PC to refresh live directly here."
              : "External court portal did not return updated data for this case. Existing values preserved.",
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to refresh RLA case." };
  }
}

export async function deleteRlaCaseAction(id: string): Promise<ActionResult> {
  try {
    await requireAdminApi();
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { success: false, error: "Database unavailable." };

    const { error } = await supabase.from("rla_cases").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete RLA case." };

    revalidatePath("/admin/rla-cases");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete RLA case." };
  }
}
