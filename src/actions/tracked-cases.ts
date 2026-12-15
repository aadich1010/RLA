"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import { verifyAdminPassword } from "@/lib/auth/verify-password";
import { trackedCaseAdminSchema, type TrackedCaseAdminInput } from "@/lib/validations";
import { getCourtByCode } from "@/config/courts";
import { parseCaseNumberAndYear } from "@/lib/utils/format";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import { fetchLiveCourtCase, getCourtAdapter } from "@/lib/court-providers";
import { dispatchCourtSyncJob } from "@/lib/court-providers/sync-queue";
import type {
  ActionResult,
  AdditionalTrackedMatch,
  CourtCode,
  TrackedCaseRow,
} from "@/types";

export interface AdminLiveLookupResult {
  found: boolean;
  saved: boolean;
  source: "live_court_portal" | "database_existing" | "not_found";
  reason: string;
  message: string;
  officialPortalUrl: string | null;
  parsedCaseNumber: string;
  parsedYear: string;
  record: TrackedCaseRow | null;
  additionalMatches?: AdditionalTrackedMatch[];
}

export async function lookupAndTrackCourtCaseAction(input: {
  courtCode: CourtCode;
  caseNumber: string;
  caseYear?: string;
  autoSave?: boolean;
}): Promise<ActionResult<AdminLiveLookupResult>> {
  try {
    const admin = await requireAdminApi();
    const rawNumber = input.caseNumber?.trim() ?? "";

    if (!rawNumber || rawNumber.length > 80) {
      return {
        success: false,
        error: "Please enter a valid case number (e.g., 62386/26 or 12470).",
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
    const autoSave = input.autoSave !== false;

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { success: false, error: "Database unavailable." };
    }

    // 1) Query live court portal:
    //    - On overseas cloud servers (Vercel, Hostinger, etc.), dispatch to the
    //      firm's Pakistan Chambers Sync Worker if online.
    //    - Otherwise (or locally in Pakistan), query the official court portal directly.
    const useChambersWorker = Boolean(
      process.env.VERCEL || process.env.COURT_SYNC_USE_WORKER === "true"
    );
    let live = useChambersWorker
      ? await dispatchCourtSyncJob(supabase, {
          courtCode: input.courtCode,
          caseNumber,
          caseYear,
          autoSave,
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
      const nowIso = new Date().toISOString();
      const portalUrl = live.officialPortalUrl ?? defaultPortalUrl;
      const targetCourtCode = live.data.resolvedCourtCode ?? input.courtCode;
      const targetCourtDef = getCourtByCode(targetCourtCode);

      if (autoSave) {
        const { data: upserted, error: upsertError } = await supabase
          .from("tracked_cases")
          .upsert(
            {
              court_code: targetCourtCode,
              court_name: targetCourtDef.name,
              case_number: caseNumber,
              case_year: caseYear,
              case_title: live.data.caseTitle
                ? sanitizePlainText(live.data.caseTitle)
                : null,
              petitioner_vs_respondent: live.data.petitionerVsRespondent
                ? sanitizePlainText(live.data.petitionerVsRespondent)
                : null,
              next_hearing_date: live.data.nextHearingDate
                ? sanitizePlainText(live.data.nextHearingDate)
                : null,
              bench_judge: live.data.benchJudge
                ? sanitizePlainText(live.data.benchJudge)
                : null,
              case_status: live.data.caseStatus
                ? sanitizePlainText(live.data.caseStatus)
                : null,
              source_type: "court_portal",
              source_portal_url: portalUrl,
              last_synced_at: nowIso,
              updated_by: admin.userId,
            },
            { onConflict: "court_code,case_number,case_year" }
          )
          .select("*")
          .single();

        if (!upsertError && upserted) {
          revalidatePath("/track-case");
          revalidatePath("/admin");
          revalidatePath("/admin/tracker");

          return {
            success: true,
            data: {
              found: true,
              saved: true,
              source: "live_court_portal",
              reason: live.reason,
              message: `Live record fetched from ${targetCourtDef.name} and saved to tracked registry.`,
              officialPortalUrl: portalUrl,
              parsedCaseNumber: caseNumber,
              parsedYear: caseYear,
              record: upserted,
              additionalMatches: live.data.additionalMatches,
            },
          };
        }
      }

      // Preview-only (e.g. inside Add/Edit modal) or fallback ephemeral record
      const previewRecord: TrackedCaseRow = {
        id: "live-preview",
        court_code: targetCourtCode,
        court_name: targetCourtDef.name,
        case_number: caseNumber,
        case_year: caseYear,
        case_title: live.data.caseTitle,
        petitioner_vs_respondent: live.data.petitionerVsRespondent,
        next_hearing_date: live.data.nextHearingDate,
        bench_judge: live.data.benchJudge,
        case_status: live.data.caseStatus,
        source_type: "court_portal",
        source_portal_url: portalUrl,
        clerk_notes: null,
        last_synced_at: nowIso,
        updated_by: admin.userId,
        created_at: nowIso,
        updated_at: nowIso,
      };

      return {
        success: true,
        data: {
          found: true,
          saved: false,
          source: "live_court_portal",
          reason: live.reason,
          message: `Live details retrieved from ${targetCourtDef.name}.`,
          officialPortalUrl: portalUrl,
          parsedCaseNumber: caseNumber,
          parsedYear: caseYear,
          record: previewRecord,
          additionalMatches: live.data.additionalMatches,
        },
      };
    }

    // 2) Check existing database record as fallback
    const { data: existing } = await supabase
      .from("tracked_cases")
      .select("*")
      .eq("court_code", input.courtCode)
      .eq("case_number", caseNumber)
      .eq("case_year", caseYear)
      .maybeSingle();

    if (existing) {
      return {
        success: true,
        data: {
          found: true,
          saved: true,
          source: "database_existing",
          reason: live.reason,
          message: `Live portal did not return an updated record (${live.reason}); showing existing saved record.`,
          officialPortalUrl: existing.source_portal_url || defaultPortalUrl,
          parsedCaseNumber: caseNumber,
          parsedYear: caseYear,
          record: existing,
        },
      };
    }

    // 3) Clear, honest court-specific explanation
    let message = `No matching case was found on ${courtDef.name} for ${caseNumber}/${caseYear}.`;
    const isLhcCourt =
      input.courtCode === "LHC" ||
      input.courtCode === "LHC_MULTAN" ||
      input.courtCode === "LHC_RAWALPINDI";
    const isDistrictPunjabCourt =
      input.courtCode === "DSC_LHR" ||
      input.courtCode === "SESSION_COURT" ||
      input.courtCode === "CIVIL_COURT" ||
      input.courtCode === "DISTRICT_COURT" ||
      input.courtCode === "MODEL_TOWN_COURT" ||
      input.courtCode === "JUDICIAL_COMPLEX";
    const isCooperativeCourt =
      input.courtCode === "PCD_SECRETARY" ||
      input.courtCode === "RCS" ||
      input.courtCode === "DRCS" ||
      input.courtCode === "CRCS" ||
      input.courtCode === "ARCS";

    if (isLhcCourt) {
      if (live.reason === "timeout" || live.reason === "http_error" || live.reason === "captcha_or_blocked") {
        message = useChambersWorker
          ? `${courtDef.name} (data.lhc.gov.pk) requires a Pakistan IP. Start start-court-sync.bat on your Lahore chambers PC to enable live fetching directly on this web portal — or open the official LHC portal below.`
          : `${courtDef.name} portal did not respond in time (${live.reason}). Please retry or verify directly on the official LHC portal.`;
      } else {
        const benchHint =
          input.courtCode === "LHC_MULTAN"
            ? "Multan Bench (Last Hearing Status, Regular & Urgent Cause Lists)"
            : input.courtCode === "LHC_RAWALPINDI"
              ? "Rawalpindi Bench (Last Hearing Status, Regular & Urgent Cause Lists)"
              : "Last Hearing Status, Regular & Urgent Cause Lists across Lahore, Rawalpindi, Multan, and Bahawalpur benches";
        message = `No matching case was returned by ${courtDef.name} (${benchHint}) for ${caseNumber}/${caseYear}.`;
      }
    } else if (input.courtCode === "SCP") {
      if (live.reason === "captcha_or_blocked" || live.reason === "timeout" || live.reason === "http_error") {
        message = useChambersWorker
          ? `Supreme Court of Pakistan (scp.gov.pk) blocks overseas datacenter IPs. Start start-court-sync.bat on your Lahore chambers PC to enable live active cause-list fetching directly here — or verify on the official portal below.`
          : `Supreme Court of Pakistan portal could not be reached (${live.reason}). Verify directly on the official portal below or add a clerk-maintained record.`;
      } else {
        message = `Case ${caseNumber}/${caseYear} is not listed on the current active Supreme Court of Pakistan cause list. For older or unfixed Supreme Court cases, check the official reCAPTCHA-protected portal or add a clerk-maintained record below.`;
      }
    } else if (isDistrictPunjabCourt) {
      message = `${courtDef.name} (dsj.punjab.gov.pk) requires human CAPTCHA verification and does not permit automated scraping. Verify directly on the official portal and save as a clerk-maintained record.`;
    } else if (isCooperativeCourt) {
      message = `${courtDef.name} does not expose an automated public case API. Enter the hearing details below to maintain an internal clerk-verified record.`;
    }

    return {
      success: true,
      data: {
        found: false,
        saved: false,
        source: "not_found",
        reason: live.reason,
        message,
        officialPortalUrl: defaultPortalUrl,
        parsedCaseNumber: caseNumber,
        parsedYear: caseYear,
        record: null,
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
    const { caseNumber: normalizedCaseNo, caseYear: resolvedCaseYear } =
      parseCaseNumberAndYear(parsed.data.caseNumber, parsed.data.caseYear);

    // Manual clerk entry is explicitly marked source_type='manual' — never falsely labeled as live court data
    const payload = {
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

    const adapter = getCourtAdapter(existing.court_code);
    const useChambersWorker = Boolean(
      process.env.VERCEL || process.env.COURT_SYNC_USE_WORKER === "true"
    );
    let live = useChambersWorker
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

    const isCloudBlocked =
      useChambersWorker &&
      (live.reason === "timeout" ||
        live.reason === "captcha_or_blocked" ||
        live.reason === "http_error");

    return {
      success: true,
      data: {
        refreshedFromPortal: false,
        message:
          live.reason === "disabled_by_config" || live.reason === "endpoint_unconfigured"
            ? "Automated lookup is not permitted on this court portal (CAPTCHA/restriction). Record remains clerk-maintained."
            : isCloudBlocked
              ? "Pakistan court portals block overseas cloud servers (such as Vercel or Hostinger). Start start-court-sync.bat on your Lahore chambers PC to refresh live directly from this portal."
              : "External court portal did not return live data for this case (not on current cause list, timeout, or unmatched record). Existing values preserved.",
      },
    };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to refresh tracked case." };
  }
}

export async function deleteTrackedCaseAction(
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
      .from("tracked_cases")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return { success: false, error: "Tracked case not found." };
    }

    const { error: archiveError } = await supabase.from("deleted_records").insert({
      source_table: "tracked_cases",
      source_record_id: existing.id,
      serial_number: null,
      case_number: `${existing.case_number} / ${existing.case_year}`,
      title:
        existing.case_title ||
        existing.petitioner_vs_respondent ||
        `Case ${existing.case_number}/${existing.case_year}`,
      court_name: existing.court_name,
      location: existing.bench_judge,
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

    const { error } = await supabase.from("tracked_cases").delete().eq("id", id);
    if (error) return { success: false, error: "Failed to delete tracked case." };

    revalidatePath("/track-case");
    revalidatePath("/admin");
    revalidatePath("/admin/tracker");
    revalidatePath("/admin/deleted-cases");
    return { success: true };
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return { success: false, error: "Unauthorized administrator access." };
    }
    return { success: false, error: "Unable to delete tracked case." };
  }
}
