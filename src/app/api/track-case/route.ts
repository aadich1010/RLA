import { NextResponse, type NextRequest } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { trackCaseLookupSchema } from "@/lib/validations";
import { checkRateLimit, extractClientIp } from "@/lib/utils/rate-limit";
import { readBoundedJsonBody } from "@/lib/utils/http";
import { parseCaseNumberAndYear } from "@/lib/utils/format";
import { getCourtByCode } from "@/config/courts";
import { fetchLiveCourtCase, getCourtAdapter } from "@/lib/court-providers";
import { dispatchCourtSyncJob } from "@/lib/court-providers/sync-queue";
import type { CaseTrackApiResponse, TrackedCaseRow } from "@/types";

export const maxDuration = 30;

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

function isWithinCacheWindow(timestamp: string | null | undefined): boolean {
  if (!timestamp) return false;
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) return false;
  return Date.now() - parsed < TWELVE_HOURS_MS;
}

function computeCacheValidUntil(timestamp: string | null | undefined): string | null {
  if (!timestamp) return null;
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed + TWELVE_HOURS_MS).toISOString();
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting: 25 lookups per 5 minutes per IP
    const clientIp = extractClientIp(request.headers);
    const rate = checkRateLimit(`track-case:${clientIp}`, 25, 5 * 60 * 1000);

    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "X-RateLimit-Remaining": "0",
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // STEP 1 — Bounded JSON parsing + Input Validation with Zod
    const bodyResult = await readBoundedJsonBody(request, 8_192);
    if (!bodyResult.ok) {
      return bodyResult.response;
    }

    const parsed = trackCaseLookupSchema.safeParse(bodyResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please provide a valid court, case number, and 4-digit year.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const courtCode = parsed.data.court;
    const { caseNumber, caseYear } = parseCaseNumberAndYear(
      parsed.data.caseNumber,
      parsed.data.year
    );
    const courtDef = getCourtByCode(courtCode);
    const adapter = getCourtAdapter(courtCode);
    const officialPortalUrl = adapter.getOfficialPortalUrl();

    // STEP 2 — Supabase Cache Lookup (12-hour cache validity period)
    const publicClient = createSupabasePublicClient();
    let existingRecord: TrackedCaseRow | null = null;

    if (publicClient) {
      const { data, error } = await publicClient
        .from("tracked_cases")
        .select("*")
        .eq("court_code", courtCode)
        .eq("case_number", caseNumber)
        .eq("case_year", caseYear)
        .maybeSingle();

      if (error) {
        console.error("[API /track-case] Cache lookup error:", error.code);
      } else {
        existingRecord = data;
      }
    }

    // If a fresh external court-portal cached record exists within 12 hours, return immediately
    if (
      existingRecord &&
      existingRecord.source_type === "court_portal" &&
      isWithinCacheWindow(existingRecord.last_synced_at)
    ) {
      const responseBody: CaseTrackApiResponse = {
        found: true,
        source: "cache_fresh",
        liveVerificationAvailable: true,
        isManualRecord: false,
        cacheValidUntil: computeCacheValidUntil(existingRecord.last_synced_at),
        officialPortalUrl: existingRecord.source_portal_url || officialPortalUrl,
        notice:
          "Showing verified court-portal data cached within the last 12 hours.",
        record: existingRecord,
      };
      return NextResponse.json(responseBody, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      });
    }

    // STEP 3 — Attempt External Court Lookup (when permitted & enabled)
    // On overseas cloud servers (Vercel, Hostinger, etc.), dispatch to the firm's
    // Pakistan Chambers Sync Worker if online.
    const adminClient = createSupabaseAdminClient();
    const useChambersWorker = Boolean(
      process.env.VERCEL || process.env.COURT_SYNC_USE_WORKER === "true"
    );
    let liveResult =
      useChambersWorker && adminClient
        ? await dispatchCourtSyncJob(adminClient, {
            courtCode,
            caseNumber,
            caseYear,
            autoSave: true,
            officialPortalUrl,
            timeoutMs: 15000,
          })
        : null;

    if (!liveResult) {
      liveResult = await fetchLiveCourtCase({
        court: courtCode,
        caseNumber,
        year: caseYear,
      });
    }

    if (liveResult.success && liveResult.data) {
      const nowIso = new Date().toISOString();

      let savedRecord: TrackedCaseRow | null = null;

      if (adminClient) {
        const { data: upserted } = await adminClient
          .from("tracked_cases")
          .upsert(
            {
              court_code: courtCode,
              court_name: courtDef.name,
              case_number: caseNumber,
              case_year: caseYear,
              case_title: liveResult.data.caseTitle ?? existingRecord?.case_title ?? null,
              petitioner_vs_respondent:
                liveResult.data.petitionerVsRespondent ??
                existingRecord?.petitioner_vs_respondent ??
                null,
              next_hearing_date:
                liveResult.data.nextHearingDate ?? existingRecord?.next_hearing_date ?? null,
              bench_judge: liveResult.data.benchJudge ?? existingRecord?.bench_judge ?? null,
              case_status: liveResult.data.caseStatus ?? existingRecord?.case_status ?? null,
              source_type: "court_portal",
              source_portal_url: liveResult.officialPortalUrl ?? existingRecord?.source_portal_url ?? null,
              last_synced_at: nowIso,
            },
            { onConflict: "court_code,case_number,case_year" }
          )
          .select("*")
          .single();

        savedRecord = upserted ?? null;
      }

      const finalRecord: TrackedCaseRow = savedRecord ?? {
        id: existingRecord?.id ?? "live-ephemeral",
        court_code: courtCode,
        court_name: courtDef.name,
        case_number: caseNumber,
        case_year: caseYear,
        case_title: liveResult.data.caseTitle,
        petitioner_vs_respondent: liveResult.data.petitionerVsRespondent,
        next_hearing_date: liveResult.data.nextHearingDate,
        bench_judge: liveResult.data.benchJudge,
        case_status: liveResult.data.caseStatus,
        source_type: "court_portal",
        source_portal_url: liveResult.officialPortalUrl,
        clerk_notes: existingRecord?.clerk_notes ?? null,
        last_synced_at: nowIso,
        updated_by: null,
        created_at: existingRecord?.created_at ?? nowIso,
        updated_at: nowIso,
      };

      const responseBody: CaseTrackApiResponse = {
        found: true,
        source: "live_court_portal",
        liveVerificationAvailable: true,
        isManualRecord: false,
        cacheValidUntil: computeCacheValidUntil(nowIso),
        officialPortalUrl: finalRecord.source_portal_url || officialPortalUrl,
        notice: `Live record retrieved directly from the official ${courtDef.name} public case management portal.`,
        record: finalRecord,
        additionalMatches: liveResult.data.additionalMatches,
      };

      return NextResponse.json(responseBody, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      });
    }

    // STEP 4 — Fallback to Clerk-Maintained or Last Cached Supabase Record
    if (existingRecord) {
      const isManual = existingRecord.source_type === "manual";
      const responseBody: CaseTrackApiResponse = {
        found: true,
        source: isManual ? "manual_fallback" : "stale_cache_fallback",
        liveVerificationAvailable: false,
        isManualRecord: isManual,
        cacheValidUntil: null,
        officialPortalUrl: existingRecord.source_portal_url || officialPortalUrl,
        notice: isManual
          ? "Live automated verification is unavailable for this forum. Displaying the latest clerk-maintained case record verified internally by Rehmat Law Associates."
          : "Live court portal refresh is currently unavailable. Displaying the most recently synchronized record from our database.",
        record: existingRecord,
      };

      return NextResponse.json(responseBody, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      });
    }

    // No matching record found — provide court-specific helpful guidance + official portal link
    let notFoundNotice =
      "No matching case record was found for the specified court, case number, and year.";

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
      const benchScope =
        courtCode === "LHC_MULTAN"
          ? "Multan Bench (Last Hearing Status, Regular & Urgent Cause Lists)"
          : courtCode === "LHC_RAWALPINDI"
            ? "Rawalpindi Bench (Last Hearing Status, Regular & Urgent Cause Lists)"
            : "Last Hearing Status, Regular & Urgent Cause Lists across Lahore, Rawalpindi, Multan, and Bahawalpur benches";
      notFoundNotice =
        liveResult.reason === "timeout" || liveResult.reason === "http_error"
          ? `The ${courtDef.name} portal did not respond in time and no cached record was found in our chambers registry. Please try again shortly or verify directly on the official portal below.`
          : `No matching case was returned by the ${courtDef.name} public portal (${benchScope}) or our chambers registry. Double-check the exact case number and institution year (e.g., 62386/26 or 12470/21).`;
    } else if (courtCode === "SCP") {
      notFoundNotice =
        "This case was not found on the current active Supreme Court of Pakistan cause list or in our chambers registry. For historical or unfixed Supreme Court cases, verify directly on the official Supreme Court Online Case Information portal (reCAPTCHA-protected) below or contact our chambers clerk.";
    } else if (isDistrictPunjabCourt) {
      notFoundNotice = `No clerk-maintained record was found in our tracker for this ${courtDef.name} case. Because the Punjab District Judiciary portal requires human CAPTCHA verification, you may verify directly on the official portal below or contact our chambers clerk.`;
    } else if (isCooperativeCourt) {
      notFoundNotice = `No clerk-maintained record was found in our tracker for this ${courtDef.name} matter. Please contact our chambers clerk for the latest cooperative court hearing status.`;
    }

    const notFoundBody: CaseTrackApiResponse = {
      found: false,
      source: "not_found",
      liveVerificationAvailable: false,
      isManualRecord: false,
      cacheValidUntil: null,
      officialPortalUrl,
      notice: notFoundNotice,
      record: null,
    };

    return NextResponse.json(notFoundBody, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: "Unable to complete case lookup at this moment. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
