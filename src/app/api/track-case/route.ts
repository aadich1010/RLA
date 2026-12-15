import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  createSupabasePublicClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { trackCaseLookupSchema } from "@/lib/validations";
import { checkRateLimit, extractClientIp } from "@/lib/utils/rate-limit";
import { readBoundedJsonBody } from "@/lib/utils/http";
import { formatShortDate, parseCaseNumberAndYear } from "@/lib/utils/format";
import { isSafeHttpUrl, sanitizePlainText } from "@/lib/utils/sanitize";
import {
  getCourtByCode,
  getCourtCodeByName,
  getLinkedCourtCodes,
  getLinkedCourtNames,
  isRlaCasesForum,
} from "@/config/courts";
import { fetchLiveCourtCase, getCourtAdapter } from "@/lib/court-providers";
import { dispatchCourtSyncJob } from "@/lib/court-providers/sync-queue";
import type {
  AdditionalTrackedMatch,
  CaseTrackApiResponse,
  CourtCode,
  Database,
  PastCaseRow,
  RlaCaseRow,
  TrackedCaseListItem,
  TrackedCaseRow,
} from "@/types";

export const maxDuration = 30;

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

function isWithinCacheWindow(timestamp: string | null | undefined): boolean {
  if (!timestamp) return false;
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) return false;
  return Date.now() - parsed < TWELVE_HOURS_MS;
}

function computeCacheValidUntil(
  timestamp: string | null | undefined
): string | null {
  if (!timestamp) return null;
  const parsed = Date.parse(timestamp);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed + TWELVE_HOURS_MS).toISOString();
}

function collapseSpaces(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function compactToken(value: string): string {
  return value.replace(/[\s.]+/g, "").toUpperCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasExplicitYearSuffix(raw: string): boolean {
  return /\/\s*(\d{2}|\d{4})\s*$/.test(raw.trim());
}

function normalizeRlaRowToItem(row: RlaCaseRow): TrackedCaseListItem {
  const combinedParties = [row.petitioner_name, row.respondent_name]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" V/s ");

  const resolvedParties =
    combinedParties ||
    row.petitioner_vs_respondent?.trim() ||
    row.case_title?.trim() ||
    null;

  const resolvedTitle =
    row.case_title?.trim() ||
    resolvedParties ||
    (row.case_number?.trim()
      ? `Case No. ${row.case_number.trim()}`
      : `RLA Case #${row.serial_number}`);

  const resolvedYear = row.year?.trim() || row.case_year?.trim() || null;

  const resolvedStatus =
    row.case_status?.trim() ||
    row.outcome?.trim() ||
    (row.case_for ? `Fixed for ${row.case_for}` : null);

  const resolvedCourtName = row.court_name?.trim() || "RLA Cases";

  return {
    id: row.id,
    recordKind: "rla_case",
    serialNumber: row.serial_number,
    courtCode: getCourtCodeByName(resolvedCourtName) ?? row.court_code ?? null,
    courtName: resolvedCourtName,
    caseNumber: row.case_number?.trim() || null,
    caseYear: resolvedYear,
    caseTitle: resolvedTitle,
    petitionerVsRespondent: resolvedParties,
    previousHearingDate: row.previous_hearing_date ?? null,
    currentHearingDate: row.current_hearing_date ?? null,
    nextHearingDate: row.next_hearing_date ?? null,
    caseFor: row.case_for ?? null,
    location: row.location?.trim() || null,
    benchJudge: row.bench_judge?.trim() || null,
    caseStatus: resolvedStatus,
    category: row.category?.trim() || null,
    summary: row.summary?.trim() || null,
    outcome: row.outcome?.trim() || null,
    clerkNotes: row.clerk_notes?.trim() || null,
    pdfUrl: isSafeHttpUrl(row.pdf_url) ? row.pdf_url : null,
    isPublished: row.is_published,
    sourceType: "rla_docket",
    sourcePortalUrl: isSafeHttpUrl(row.source_portal_url)
      ? row.source_portal_url
      : null,
    lastSyncedAt: row.last_synced_at ?? row.updated_at,
    updatedAt: row.updated_at,
  };
}

function normalizePastRowToItem(row: PastCaseRow): TrackedCaseListItem {
  const combinedParties = [row.petitioner_name, row.respondent_name]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" V/s ");

  const resolvedParties =
    combinedParties || row.case_title?.trim() || null;

  const resolvedTitle =
    row.case_title?.trim() ||
    resolvedParties ||
    (row.case_number?.trim()
      ? `Case No. ${row.case_number.trim()}`
      : `Case #${row.serial_number}`);

  const resolvedCourtName = row.court_name?.trim() || "Court Record";
  const resolvedStatus =
    row.outcome?.trim() ||
    (row.case_for ? `Fixed for ${row.case_for}` : "Published Case Record");

  return {
    id: row.id,
    recordKind: "rla_case",
    serialNumber: row.serial_number,
    courtCode: getCourtCodeByName(resolvedCourtName),
    courtName: resolvedCourtName,
    caseNumber: row.case_number?.trim() || null,
    caseYear: row.year?.trim() || null,
    caseTitle: resolvedTitle,
    petitionerVsRespondent: resolvedParties,
    previousHearingDate: row.previous_hearing_date ?? null,
    currentHearingDate: row.current_hearing_date ?? null,
    nextHearingDate: row.next_hearing_date ?? null,
    caseFor: row.case_for ?? null,
    location: row.location?.trim() || null,
    benchJudge: null,
    caseStatus: resolvedStatus,
    category: row.category?.trim() || null,
    summary: row.summary?.trim() || null,
    outcome: row.outcome?.trim() || null,
    clerkNotes: null,
    pdfUrl: isSafeHttpUrl(row.pdf_url) ? row.pdf_url : null,
    isPublished: row.is_published,
    sourceType: "rla_docket",
    sourcePortalUrl: null,
    lastSyncedAt: row.updated_at,
    updatedAt: row.updated_at,
  };
}

function normalizeTrackedRowToItem(row: TrackedCaseRow): TrackedCaseListItem {
  const resolvedTitle =
    row.case_title?.trim() ||
    row.petitioner_vs_respondent?.trim() ||
    `Case No. ${row.case_number}${row.case_year ? ` / ${row.case_year}` : ""}`;

  return {
    id: row.id,
    recordKind: "tracked_case",
    serialNumber: null,
    courtCode: row.court_code,
    courtName: row.court_name,
    caseNumber: row.case_number,
    caseYear: row.case_year,
    caseTitle: resolvedTitle,
    petitionerVsRespondent: row.petitioner_vs_respondent?.trim() || null,
    previousHearingDate: null,
    currentHearingDate: null,
    nextHearingDate: row.next_hearing_date?.trim() || null,
    caseFor: null,
    location: null,
    benchJudge: row.bench_judge?.trim() || null,
    caseStatus: row.case_status?.trim() || null,
    category: null,
    summary: null,
    outcome: null,
    clerkNotes: row.clerk_notes?.trim() || null,
    pdfUrl: null,
    sourceType: row.source_type === "court_portal" ? "court_portal" : "manual",
    sourcePortalUrl: isSafeHttpUrl(row.source_portal_url)
      ? row.source_portal_url
      : null,
    lastSyncedAt: row.last_synced_at ?? row.updated_at,
    updatedAt: row.updated_at,
  };
}

function itemToLegacyTrackedRow(
  item: TrackedCaseListItem,
  fallbackCourtCode: CourtCode = "LHC"
): TrackedCaseRow {
  return {
    id: item.id,
    court_code: item.courtCode ?? fallbackCourtCode,
    court_name: item.courtName,
    case_number:
      item.caseNumber ?? (item.serialNumber ? `Sr. ${item.serialNumber}` : "—"),
    case_year: item.caseYear ?? "",
    case_title: item.caseTitle,
    petitioner_vs_respondent: item.petitionerVsRespondent,
    next_hearing_date: item.nextHearingDate,
    bench_judge: item.benchJudge ?? item.location,
    case_status: item.caseStatus,
    source_type: item.sourceType === "court_portal" ? "court_portal" : "manual",
    source_portal_url: item.sourcePortalUrl,
    clerk_notes: item.clerkNotes ?? item.summary,
    last_synced_at: item.lastSyncedAt,
    updated_by: null,
    created_at: item.updatedAt,
    updated_at: item.updatedAt,
  };
}

function buildDedupKey(
  caseNumber: string | null | undefined,
  caseYear: string | null | undefined
): string | null {
  if (!caseNumber || !caseNumber.trim()) return null;
  const parsed = parseCaseNumberAndYear(caseNumber, caseYear ?? undefined);
  const base = compactToken(parsed.caseNumber);
  if (!base) return null;
  const resolvedYear =
    hasExplicitYearSuffix(caseNumber) ||
    (caseYear && /^\d{4}$/.test(caseYear.trim()))
      ? parsed.caseYear
      : "";
  return `${base}::${resolvedYear}`;
}

function mergeRlaAndTrackedItem(
  rlaItem: TrackedCaseListItem,
  trackedItem: TrackedCaseListItem
): TrackedCaseListItem {
  if (trackedItem.sourceType === "court_portal") {
    return {
      ...trackedItem,
      serialNumber: rlaItem.serialNumber,
      caseTitle: trackedItem.caseTitle || rlaItem.caseTitle,
      petitionerVsRespondent:
        trackedItem.petitionerVsRespondent || rlaItem.petitionerVsRespondent,
      previousHearingDate: rlaItem.previousHearingDate,
      currentHearingDate: rlaItem.currentHearingDate,
      nextHearingDate: trackedItem.nextHearingDate || rlaItem.nextHearingDate,
      caseFor: rlaItem.caseFor,
      location: rlaItem.location,
      category: rlaItem.category,
      summary: rlaItem.summary,
      outcome: rlaItem.outcome,
      pdfUrl: rlaItem.pdfUrl,
      isPublished: rlaItem.isPublished,
      clerkNotes: trackedItem.clerkNotes || rlaItem.clerkNotes,
    };
  }

  return {
    ...rlaItem,
    benchJudge: rlaItem.benchJudge || trackedItem.benchJudge,
    caseStatus: rlaItem.caseStatus || trackedItem.caseStatus,
    clerkNotes: rlaItem.clerkNotes || trackedItem.clerkNotes,
    sourcePortalUrl: rlaItem.sourcePortalUrl || trackedItem.sourcePortalUrl,
    nextHearingDate: rlaItem.nextHearingDate || trackedItem.nextHearingDate,
  };
}

function mergeCourtListItems(
  rlaRows: RlaCaseRow[],
  pastRows: PastCaseRow[],
  trackedRows: TrackedCaseRow[]
): TrackedCaseListItem[] {
  const rlaItems = rlaRows.map(normalizeRlaRowToItem);
  const pastItems = pastRows.map(normalizePastRowToItem);
  const trackedItems = trackedRows.map(normalizeTrackedRowToItem);

  const indexByKey = new Map<string, number>();
  const seenIds = new Set<string>();
  const combined: TrackedCaseListItem[] = [];

  for (const item of [...rlaItems, ...pastItems]) {
    if (seenIds.has(item.id)) continue;
    const key = buildDedupKey(item.caseNumber, item.caseYear);
    if (key && indexByKey.has(key)) continue;

    seenIds.add(item.id);
    if (key) {
      indexByKey.set(key, combined.length);
    }
    combined.push(item);
  }

  for (const trackedItem of trackedItems) {
    const key = buildDedupKey(trackedItem.caseNumber, trackedItem.caseYear);
    if (key && indexByKey.has(key)) {
      const existingIdx = indexByKey.get(key)!;
      combined[existingIdx] = mergeRlaAndTrackedItem(
        combined[existingIdx]!,
        trackedItem
      );
      continue;
    }
    combined.push(trackedItem);
  }

  return combined;
}

/**
 * Scores how closely a candidate record's case number matches a user query
 * (works seamlessly without a separate Case Year input field).
 * Returns 0 for non-matches, higher numbers for closer matches.
 */
function scoreCaseNumberMatch(
  queryRaw: string,
  candidateCaseNumber: string | null | undefined,
  candidateYear: string | null | undefined
): number {
  if (!candidateCaseNumber || !candidateCaseNumber.trim()) return 0;

  const qNorm = collapseSpaces(queryRaw).toUpperCase();
  const cNorm = collapseSpaces(candidateCaseNumber).toUpperCase();
  if (!qNorm || !cNorm) return 0;

  const candYear = candidateYear?.trim() ?? "";
  const qHasYear = hasExplicitYearSuffix(qNorm);
  const cHasYear = hasExplicitYearSuffix(cNorm);
  const qParsed = parseCaseNumberAndYear(qNorm);
  const cParsed = parseCaseNumberAndYear(cNorm, candYear || undefined);

  // 1. Exact full string match (collapsed spaces, case-insensitive)
  if (qNorm === cNorm) {
    return 100;
  }

  // 2. Exact match with "/YYYY" or "/YY" appended to candidate case number
  if (candYear && /^\d{4}$/.test(candYear)) {
    if (
      qNorm === `${cNorm}/${candYear}` ||
      qNorm === `${cNorm}/${candYear.slice(-2)}`
    ) {
      return 100;
    }
  }

  if (qHasYear) {
    const candEffectiveYear =
      cHasYear || /^\d{4}$/.test(candYear) ? cParsed.caseYear : null;

    if (
      qParsed.caseNumber === cParsed.caseNumber &&
      candEffectiveYear === qParsed.caseYear
    ) {
      return 100;
    }

    if (
      compactToken(qParsed.caseNumber) === compactToken(cParsed.caseNumber) &&
      candEffectiveYear === qParsed.caseYear
    ) {
      return 90;
    }

    // If an explicit year was entered and candidate has a conflicting year, reject
    if (candEffectiveYear && candEffectiveYear !== qParsed.caseYear) {
      return 0;
    }

    const boundaryRegex = new RegExp(
      `(?:^|[^0-9A-Za-z])${escapeRegExp(qParsed.caseNumber)}(?:$|[^0-9A-Za-z])`,
      "i"
    );
    if (boundaryRegex.test(cParsed.caseNumber)) {
      return 45;
    }

    return 0;
  }

  // Query did NOT include an explicit year suffix (e.g., "68043", "520", "84", "49487", "ICA No.49487")
  if (qNorm === cParsed.caseNumber) {
    return 85;
  }

  if (
    compactToken(qNorm) === compactToken(cNorm) ||
    compactToken(qNorm) === compactToken(cParsed.caseNumber)
  ) {
    return 75;
  }

  // Non-alphanumeric boundary match (so "84" matches "No. 84" or "84/2026" but NOT "184")
  const boundaryRegex = new RegExp(
    `(?:^|[^0-9A-Za-z])${escapeRegExp(qNorm)}(?:$|[^0-9A-Za-z])`,
    "i"
  );
  if (boundaryRegex.test(cNorm) || boundaryRegex.test(cParsed.caseNumber)) {
    return 50;
  }

  // Substring fallback only for queries of at least 3 chars
  if (qNorm.length >= 3 && cNorm.includes(qNorm)) {
    return 20;
  }

  return 0;
}

function pickTopMatches<T>(
  rows: T[],
  queryRaw: string,
  extract: (row: T) => {
    caseNumber: string | null | undefined;
    year: string | null | undefined;
  }
): { bestScore: number; matches: T[] } {
  let bestScore = 0;
  const scored: Array<{ row: T; score: number }> = [];

  for (const row of rows) {
    const { caseNumber, year } = extract(row);
    const score = scoreCaseNumberMatch(queryRaw, caseNumber, year);
    if (score > 0) {
      scored.push({ row, score });
      if (score > bestScore) {
        bestScore = score;
      }
    }
  }

  if (bestScore === 0) {
    return { bestScore: 0, matches: [] };
  }

  return {
    bestScore,
    matches: scored
      .filter((entry) => entry.score === bestScore)
      .map((entry) => entry.row),
  };
}

function itemToAdditionalMatch(
  item: TrackedCaseListItem
): AdditionalTrackedMatch {
  const hearingDisplay = item.nextHearingDate
    ? /^\d{4}-\d{2}-\d{2}$/.test(item.nextHearingDate)
      ? formatShortDate(item.nextHearingDate)
      : item.nextHearingDate
    : item.currentHearingDate
      ? formatShortDate(item.currentHearingDate)
      : "To be fixed";

  return {
    caseTitle: item.caseNumber
      ? `${item.caseNumber}${item.caseYear ? ` / ${item.caseYear}` : ""}`
      : item.caseTitle,
    petitionerVsRespondent: item.petitionerVsRespondent || item.caseTitle,
    benchJudge: item.benchJudge || item.location || item.courtName,
    hearingDate: hearingDisplay,
    caseStatus:
      item.caseStatus || (item.caseFor ? `For: ${item.caseFor}` : "—"),
    location: item.location || item.courtName,
  };
}

/**
 * Persists a verified live-fetched court case into public.tracked_cases under
 * its exact court category so subsequent court-category listings and lookups
 * immediately find it. Strictly server-side:
 *   1. Prefers SUPABASE_SERVICE_ROLE_KEY admin client (production / Vercel)
 *   2. Falls back to the caller's authenticated admin session if signed in
 *   3. Falls back to server-only COURT_SYNC_ADMIN_* credentials on local dev
 */
async function persistLiveTrackedCase(params: {
  adminClient: SupabaseClient<Database> | null;
  sessionClient: SupabaseClient<Database> | null;
  payload: Database["public"]["Tables"]["tracked_cases"]["Insert"];
}): Promise<TrackedCaseRow | null> {
  const { adminClient, sessionClient, payload } = params;

  const tryUpsert = async (
    client: SupabaseClient<Database>
  ): Promise<TrackedCaseRow | null> => {
    const { data, error } = await client
      .from("tracked_cases")
      .upsert(payload, { onConflict: "court_code,case_number,case_year" })
      .select("*")
      .single();

    if (error || !data) {
      return null;
    }
    return data;
  };

  // Tier 1: Server-only service role client
  if (adminClient) {
    const saved = await tryUpsert(adminClient);
    if (saved) return saved;
  }

  // Tier 2: Authenticated admin session client (respects RLS private.is_admin())
  if (sessionClient) {
    const saved = await tryUpsert(sessionClient);
    if (saved) return saved;
  }

  // Tier 3: Ephemeral server-only sync-worker admin credentials (local dev fallback)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const syncEmail = process.env.COURT_SYNC_ADMIN_EMAIL?.trim();
  const syncPassword = process.env.COURT_SYNC_ADMIN_PASSWORD?.trim();

  if (supabaseUrl && supabaseAnonKey && syncEmail && syncPassword) {
    try {
      const ephemeral = createClient<Database>(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      const { data: authData, error: authErr } =
        await ephemeral.auth.signInWithPassword({
          email: syncEmail,
          password: syncPassword,
        });

      if (!authErr && authData.user) {
        const saved = await tryUpsert(ephemeral);
        await ephemeral.auth.signOut().catch(() => undefined);
        if (saved) return saved;
      }
    } catch {
      // Non-fatal: still return live parsed result to the user
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting: 40 lookups per 5 minutes per IP
    const clientIp = extractClientIp(request.headers);
    const rate = checkRateLimit(`track-case:${clientIp}`, 40, 5 * 60 * 1000);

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
          error:
            "Please select a valid court forum or RLA Cases and check the case number.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const selectedForum = parsed.data.court;
    const rawCaseNumber = (parsed.data.caseNumber ?? "").trim();
    const responseHeaders = {
      "Cache-Control": "no-store",
      "X-RateLimit-Remaining": String(rate.remaining),
    };

    // Use session-aware server client so RLS applies accurately
    // (published RLA cases for public visitors; full docket for authenticated admins).
    const supabase =
      (await createSupabaseServerClient()) ?? createSupabasePublicClient();

    // =========================================================================
    // PATH A: "RLA Cases" selected in the Court Forum dropdown
    // =========================================================================
    if (isRlaCasesForum(selectedForum)) {
      let rlaRows: RlaCaseRow[] = [];

      if (supabase) {
        const { data, error } = await supabase
          .from("rla_cases")
          .select("*")
          .order("serial_number", { ascending: true })
          .limit(1000);

        if (error) {
          console.error("[API /track-case] RLA cases lookup error:", error.code);
        } else {
          rlaRows = data ?? [];
        }
      }

      // A1 — No case number provided -> Return FULL list of all RLA Cases
      if (!rawCaseNumber) {
        const items = rlaRows.map(normalizeRlaRowToItem);

        if (items.length === 0) {
          const emptyBody: CaseTrackApiResponse = {
            found: false,
            mode: "list",
            forumLabel: "RLA Cases",
            source: "not_found",
            liveVerificationAvailable: false,
            isManualRecord: true,
            cacheValidUntil: null,
            officialPortalUrl: null,
            notice:
              "No RLA cases are currently available to display. Please contact our chambers clerk for assistance.",
            record: null,
            records: [],
            totalCount: 0,
          };
          return NextResponse.json(emptyBody, {
            status: 200,
            headers: responseHeaders,
          });
        }

        const listBody: CaseTrackApiResponse = {
          found: true,
          mode: "list",
          forumLabel: "RLA Cases",
          source: "rla_docket",
          liveVerificationAvailable: false,
          isManualRecord: true,
          cacheValidUntil: null,
          officialPortalUrl: null,
          notice: `Displaying all ${items.length} case${items.length === 1 ? "" : "s"} registered in the Rehmat Law Associates (RLA) Cases docket.`,
          record: null,
          records: items,
          totalCount: items.length,
        };
        return NextResponse.json(listBody, {
          status: 200,
          headers: responseHeaders,
        });
      }

      // A2 — Specific case number entered under "RLA Cases" -> Show ONLY matching case details
      const { matches } = pickTopMatches(rlaRows, rawCaseNumber, (row) => ({
        caseNumber: row.case_number,
        year: row.year ?? row.case_year,
      }));

      if (matches.length === 0) {
        const notFoundBody: CaseTrackApiResponse = {
          found: false,
          mode: "single",
          forumLabel: "RLA Cases",
          source: "not_found",
          liveVerificationAvailable: false,
          isManualRecord: true,
          cacheValidUntil: null,
          officialPortalUrl: null,
          notice: `No RLA case matching "${rawCaseNumber}" was found in the RLA Cases docket. Leave the Case Number field blank and click Track Case Status to browse all RLA cases.`,
          record: null,
          detailItem: null,
        };
        return NextResponse.json(notFoundBody, {
          status: 200,
          headers: responseHeaders,
        });
      }

      const matchedItems = matches.map(normalizeRlaRowToItem);
      const primaryItem = matchedItems[0]!;
      const extraMatches =
        matchedItems.length > 1
          ? matchedItems.slice(1).map(itemToAdditionalMatch)
          : undefined;

      const singleBody: CaseTrackApiResponse = {
        found: true,
        mode: "single",
        forumLabel: "RLA Cases",
        source: "rla_docket",
        liveVerificationAvailable: false,
        isManualRecord: true,
        cacheValidUntil: null,
        officialPortalUrl: primaryItem.sourcePortalUrl,
        notice:
          "Displaying verified chambers docket details from the Rehmat Law Associates RLA Cases register.",
        record: itemToLegacyTrackedRow(primaryItem),
        detailItem: primaryItem,
        additionalMatches: extraMatches,
      };
      return NextResponse.json(singleBody, {
        status: 200,
        headers: responseHeaders,
      });
    }

    // =========================================================================
    // PATH B: A specific Court Forum is selected
    //   - Each forum strictly links to its exact court category.
    //   - "District & Sessions Courts Lahore" (DSC_LHR) also links its
    //     subordinate Lahore forums (Session, Civil, District, Model Town,
    //     Judicial Complex).
    // =========================================================================
    const courtCode: CourtCode = selectedForum;
    const courtDef = getCourtByCode(courtCode);
    const adapter = getCourtAdapter(courtCode);
    const officialPortalUrl = adapter.getOfficialPortalUrl();

    const linkedCourtCodes = getLinkedCourtCodes(courtCode);
    const linkedCourtNames = getLinkedCourtNames(courtCode);

    // Fetch existing database records linked to this court category
    // (tracked_cases + rla_cases + past_cases)
    let courtTrackedRows: TrackedCaseRow[] = [];
    let courtRlaRows: RlaCaseRow[] = [];
    let courtPastRows: PastCaseRow[] = [];

    if (supabase) {
      const [trackedRes, rlaRes, pastRes] = await Promise.all([
        linkedCourtCodes.length > 1
          ? supabase
              .from("tracked_cases")
              .select("*")
              .in("court_code", linkedCourtCodes)
              .order("updated_at", { ascending: false })
              .limit(500)
          : supabase
              .from("tracked_cases")
              .select("*")
              .eq("court_code", courtCode)
              .order("updated_at", { ascending: false })
              .limit(500),
        linkedCourtNames.length > 1
          ? supabase
              .from("rla_cases")
              .select("*")
              .in("court_name", linkedCourtNames)
              .order("serial_number", { ascending: true })
              .limit(1000)
          : supabase
              .from("rla_cases")
              .select("*")
              .ilike("court_name", courtDef.name)
              .order("serial_number", { ascending: true })
              .limit(1000),
        linkedCourtNames.length > 1
          ? supabase
              .from("past_cases")
              .select("*")
              .in("court_name", linkedCourtNames)
              .order("serial_number", { ascending: true })
              .limit(500)
          : supabase
              .from("past_cases")
              .select("*")
              .ilike("court_name", courtDef.name)
              .order("serial_number", { ascending: true })
              .limit(500),
      ]);

      if (trackedRes.error) {
        console.error(
          "[API /track-case] Tracked cases lookup error:",
          trackedRes.error.code
        );
      } else {
        courtTrackedRows = trackedRes.data ?? [];
      }

      if (rlaRes.error) {
        console.error(
          "[API /track-case] Court RLA cases lookup error:",
          rlaRes.error.code
        );
      } else {
        courtRlaRows = rlaRes.data ?? [];
      }

      if (pastRes.error) {
        console.error(
          "[API /track-case] Court past cases lookup error:",
          pastRes.error.code
        );
      } else {
        courtPastRows = pastRes.data ?? [];
      }
    }

    // B1 — No case number entered -> Return FULL list of all relevant cases for this court
    if (!rawCaseNumber) {
      const mergedItems = mergeCourtListItems(
        courtRlaRows,
        courtPastRows,
        courtTrackedRows
      );

      if (mergedItems.length === 0) {
        const emptyCourtBody: CaseTrackApiResponse = {
          found: false,
          mode: "list",
          forumLabel: courtDef.name,
          source: "not_found",
          liveVerificationAvailable: false,
          isManualRecord: false,
          cacheValidUntil: null,
          officialPortalUrl,
          notice: `No cases are currently registered under ${courtDef.name} in our chambers docket or case tracker. Enter a specific case number above to search live portals (where supported) or contact our chambers clerk.`,
          record: null,
          records: [],
          totalCount: 0,
        };
        return NextResponse.json(emptyCourtBody, {
          status: 200,
          headers: responseHeaders,
        });
      }

      const hasPortalSynced = mergedItems.some(
        (item) => item.sourceType === "court_portal"
      );

      const courtListBody: CaseTrackApiResponse = {
        found: true,
        mode: "list",
        forumLabel: courtDef.name,
        source: "court_list",
        liveVerificationAvailable: hasPortalSynced,
        isManualRecord: !hasPortalSynced,
        cacheValidUntil: null,
        officialPortalUrl,
        notice:
          courtCode === "DSC_LHR"
            ? `Displaying all ${mergedItems.length} case${mergedItems.length === 1 ? "" : "s"} linked to District & Sessions Courts Lahore (including District, Session, Civil, Model Town, and Judicial Complex forums).`
            : `Displaying all ${mergedItems.length} case${mergedItems.length === 1 ? "" : "s"} registered under ${courtDef.name}. Click any case to view full details, or enter a case number above to inspect a single matter.`,
        record: null,
        records: mergedItems,
        totalCount: mergedItems.length,
      };
      return NextResponse.json(courtListBody, {
        status: 200,
        headers: responseHeaders,
      });
    }

    // B2 — Specific case number entered for this court -> Show ONLY matching case detail
    const trackedMatchResult = pickTopMatches(
      courtTrackedRows,
      rawCaseNumber,
      (row) => ({ caseNumber: row.case_number, year: row.case_year })
    );
    const rlaMatchResult = pickTopMatches(courtRlaRows, rawCaseNumber, (row) => ({
      caseNumber: row.case_number,
      year: row.year ?? row.case_year,
    }));
    const pastMatchResult = pickTopMatches(courtPastRows, rawCaseNumber, (row) => ({
      caseNumber: row.case_number,
      year: row.year,
    }));

    const existingTracked = trackedMatchResult.matches[0] ?? null;
    const existingRla = rlaMatchResult.matches[0] ?? null;
    const existingPast = pastMatchResult.matches[0] ?? null;
    const bestDocketItem: TrackedCaseListItem | null = existingRla
      ? normalizeRlaRowToItem(existingRla)
      : existingPast
        ? normalizePastRowToItem(existingPast)
        : null;
    const bestDocketScore = Math.max(
      rlaMatchResult.bestScore,
      pastMatchResult.bestScore
    );

    // Resolve lookup case number & year for external court portal queries
    const explicitYear = hasExplicitYearSuffix(rawCaseNumber);
    let resolvedLookup: { caseNumber: string; caseYear: string };
    if (explicitYear) {
      resolvedLookup = parseCaseNumberAndYear(rawCaseNumber);
    } else if (existingTracked) {
      resolvedLookup = {
        caseNumber: existingTracked.case_number,
        caseYear: existingTracked.case_year,
      };
    } else if (bestDocketItem) {
      resolvedLookup = parseCaseNumberAndYear(
        bestDocketItem.caseNumber || rawCaseNumber,
        bestDocketItem.caseYear || undefined
      );
    } else {
      resolvedLookup = parseCaseNumberAndYear(rawCaseNumber);
    }

    const { caseNumber, caseYear } = resolvedLookup;

    // STEP 2 — If a fresh (<12h) external court-portal cached record exists, return immediately
    if (
      existingTracked &&
      existingTracked.source_type === "court_portal" &&
      isWithinCacheWindow(existingTracked.last_synced_at)
    ) {
      const trackedItem = normalizeTrackedRowToItem(existingTracked);
      const detailItem = bestDocketItem
        ? mergeRlaAndTrackedItem(bestDocketItem, trackedItem)
        : trackedItem;

      const responseBody: CaseTrackApiResponse = {
        found: true,
        mode: "single",
        forumLabel: existingTracked.court_name,
        source: "cache_fresh",
        liveVerificationAvailable: true,
        isManualRecord: false,
        cacheValidUntil: computeCacheValidUntil(existingTracked.last_synced_at),
        officialPortalUrl: existingTracked.source_portal_url || officialPortalUrl,
        notice:
          "Showing verified court-portal data cached within the last 12 hours.",
        record: existingTracked,
        detailItem,
      };
      return NextResponse.json(responseBody, {
        status: 200,
        headers: responseHeaders,
      });
    }

    // STEP 3 — Attempt External Court Lookup (when supported by this court forum)
    const adminClient = createSupabaseAdminClient();
    const hasLiveEndpoint = Boolean(adapter.getLookupEndpoint());
    const useChambersWorker = Boolean(
      process.env.VERCEL || process.env.COURT_SYNC_USE_WORKER === "true"
    );

    let liveResult =
      hasLiveEndpoint && useChambersWorker && adminClient
        ? await dispatchCourtSyncJob(adminClient, {
            courtCode,
            caseNumber,
            caseYear,
            autoSave: true,
            officialPortalUrl,
            timeoutMs: 15000,
          })
        : null;

    if (!liveResult && hasLiveEndpoint) {
      liveResult = await fetchLiveCourtCase({
        court: courtCode,
        caseNumber,
        year: caseYear,
      });
    }

    if (liveResult?.success && liveResult.data) {
      const nowIso = new Date().toISOString();
      const targetCourtCode = liveResult.data.resolvedCourtCode ?? courtCode;
      const targetCourtDef = getCourtByCode(targetCourtCode);

      const upsertPayload: Database["public"]["Tables"]["tracked_cases"]["Insert"] =
        {
          court_code: targetCourtCode,
          court_name: targetCourtDef.name,
          case_number: caseNumber,
          case_year: caseYear,
          case_title: liveResult.data.caseTitle
            ? sanitizePlainText(liveResult.data.caseTitle)
            : (existingTracked?.case_title ?? null),
          petitioner_vs_respondent: liveResult.data.petitionerVsRespondent
            ? sanitizePlainText(liveResult.data.petitionerVsRespondent)
            : (existingTracked?.petitioner_vs_respondent ?? null),
          next_hearing_date: liveResult.data.nextHearingDate
            ? sanitizePlainText(liveResult.data.nextHearingDate)
            : (existingTracked?.next_hearing_date ?? null),
          bench_judge: liveResult.data.benchJudge
            ? sanitizePlainText(liveResult.data.benchJudge)
            : (existingTracked?.bench_judge ?? null),
          case_status: liveResult.data.caseStatus
            ? sanitizePlainText(liveResult.data.caseStatus)
            : (existingTracked?.case_status ?? null),
          source_type: "court_portal",
          source_portal_url:
            liveResult.officialPortalUrl ??
            existingTracked?.source_portal_url ??
            officialPortalUrl,
          last_synced_at: nowIso,
        };

      const savedRecord = await persistLiveTrackedCase({
        adminClient,
        sessionClient: supabase,
        payload: upsertPayload,
      });

      if (savedRecord) {
        revalidatePath("/track-case");
        revalidatePath("/admin");
        revalidatePath("/admin/tracker");
      }

      const finalRecord: TrackedCaseRow = savedRecord ?? {
        id: existingTracked?.id ?? "live-ephemeral",
        court_code: targetCourtCode,
        court_name: targetCourtDef.name,
        case_number: caseNumber,
        case_year: caseYear,
        case_title: upsertPayload.case_title ?? null,
        petitioner_vs_respondent:
          upsertPayload.petitioner_vs_respondent ?? null,
        next_hearing_date: upsertPayload.next_hearing_date ?? null,
        bench_judge: upsertPayload.bench_judge ?? null,
        case_status: upsertPayload.case_status ?? null,
        source_type: "court_portal",
        source_portal_url: upsertPayload.source_portal_url ?? null,
        clerk_notes: existingTracked?.clerk_notes ?? null,
        last_synced_at: nowIso,
        updated_by: null,
        created_at: existingTracked?.created_at ?? nowIso,
        updated_at: nowIso,
      };

      const trackedItem = normalizeTrackedRowToItem(finalRecord);
      const detailItem = bestDocketItem
        ? mergeRlaAndTrackedItem(bestDocketItem, trackedItem)
        : trackedItem;

      const responseBody: CaseTrackApiResponse = {
        found: true,
        mode: "single",
        forumLabel: targetCourtDef.name,
        source: "live_court_portal",
        liveVerificationAvailable: true,
        isManualRecord: false,
        cacheValidUntil: computeCacheValidUntil(nowIso),
        officialPortalUrl: finalRecord.source_portal_url || officialPortalUrl,
        notice: savedRecord
          ? `Live record retrieved from the official ${targetCourtDef.name} portal and saved automatically under ${targetCourtDef.name}.`
          : `Live record retrieved directly from the official ${targetCourtDef.name} public case management portal.`,
        record: finalRecord,
        detailItem,
        additionalMatches: liveResult.data.additionalMatches,
      };

      return NextResponse.json(responseBody, {
        status: 200,
        headers: responseHeaders,
      });
    }

    // STEP 4 — Fallback to RLA Docket, Published Archive, or Tracked Record
    if (
      bestDocketItem &&
      (!existingTracked ||
        existingTracked.source_type === "manual" ||
        bestDocketScore > trackedMatchResult.bestScore)
    ) {
      const mergedDetail = existingTracked
        ? mergeRlaAndTrackedItem(
            bestDocketItem,
            normalizeTrackedRowToItem(existingTracked)
          )
        : bestDocketItem;

      const extraDocketRows = existingRla
        ? rlaMatchResult.matches.slice(1).map(normalizeRlaRowToItem)
        : pastMatchResult.matches.slice(1).map(normalizePastRowToItem);

      const extraMatches =
        extraDocketRows.length > 0
          ? extraDocketRows.map(itemToAdditionalMatch)
          : undefined;

      const responseBody: CaseTrackApiResponse = {
        found: true,
        mode: "single",
        forumLabel: mergedDetail.courtName,
        source: "rla_docket",
        liveVerificationAvailable: false,
        isManualRecord: true,
        cacheValidUntil: null,
        officialPortalUrl: mergedDetail.sourcePortalUrl || officialPortalUrl,
        notice: `Displaying verified chambers docket details from Rehmat Law Associates (${mergedDetail.courtName}).`,
        record: itemToLegacyTrackedRow(mergedDetail, courtCode),
        detailItem: mergedDetail,
        additionalMatches: extraMatches,
      };

      return NextResponse.json(responseBody, {
        status: 200,
        headers: responseHeaders,
      });
    }

    if (existingTracked) {
      const isManual = existingTracked.source_type === "manual";
      const trackedItem = normalizeTrackedRowToItem(existingTracked);
      const detailItem = bestDocketItem
        ? mergeRlaAndTrackedItem(bestDocketItem, trackedItem)
        : trackedItem;

      const extraTrackedMatches =
        trackedMatchResult.matches.length > 1
          ? trackedMatchResult.matches
              .slice(1)
              .map((row) => itemToAdditionalMatch(normalizeTrackedRowToItem(row)))
          : undefined;

      const responseBody: CaseTrackApiResponse = {
        found: true,
        mode: "single",
        forumLabel: existingTracked.court_name,
        source: isManual ? "manual_fallback" : "stale_cache_fallback",
        liveVerificationAvailable: false,
        isManualRecord: isManual,
        cacheValidUntil: null,
        officialPortalUrl: existingTracked.source_portal_url || officialPortalUrl,
        notice: isManual
          ? "Live automated verification is unavailable for this forum. Displaying the latest clerk-maintained case record verified internally by Rehmat Law Associates."
          : "Live court portal refresh is currently unavailable. Displaying the most recently synchronized record from our database.",
        record: existingTracked,
        detailItem,
        additionalMatches: extraTrackedMatches,
      };

      return NextResponse.json(responseBody, {
        status: 200,
        headers: responseHeaders,
      });
    }

    // STEP 5 — No matching record found: provide court-specific helpful guidance
    let notFoundNotice =
      "No matching case record was found for the specified court and case number.";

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
        liveResult?.reason === "timeout" || liveResult?.reason === "http_error"
          ? `The ${courtDef.name} portal did not respond in time and no cached or RLA docket record was found. Please try again shortly, leave Case Number blank to view all registered ${courtDef.name} cases, or verify directly on the official portal below.`
          : `No matching case was returned by the ${courtDef.name} public portal (${benchScope}) or our chambers registry. Double-check the exact case number (e.g., 62386/26 or 12470/21), or leave Case Number blank to view all registered ${courtDef.name} cases.`;
    } else if (courtCode === "SCP") {
      notFoundNotice =
        "This case was not found on the current active Supreme Court of Pakistan cause list or in our chambers registry. For historical or unfixed Supreme Court cases, verify directly on the official Supreme Court Online Case Information portal (reCAPTCHA-protected) below or contact our chambers clerk.";
    } else if (isDistrictPunjabCourt) {
      notFoundNotice = `No record was found in our tracker or RLA docket for "${rawCaseNumber}" in ${courtDef.name}. Leave Case Number blank to browse all registered ${courtDef.name} cases, verify on the official portal below, or contact our chambers clerk.`;
    } else if (isCooperativeCourt) {
      notFoundNotice = `No record was found in our tracker or RLA docket for "${rawCaseNumber}" in ${courtDef.name}. Leave Case Number blank to view all registered ${courtDef.name} cases or contact our chambers clerk.`;
    }

    const notFoundBody: CaseTrackApiResponse = {
      found: false,
      mode: "single",
      forumLabel: courtDef.name,
      source: "not_found",
      liveVerificationAvailable: false,
      isManualRecord: false,
      cacheValidUntil: null,
      officialPortalUrl,
      notice: notFoundNotice,
      record: null,
      detailItem: null,
    };

    return NextResponse.json(notFoundBody, {
      status: 200,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Unable to complete case lookup at this moment. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
