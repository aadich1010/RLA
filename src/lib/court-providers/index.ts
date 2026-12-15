import "server-only";
import * as cheerio from "cheerio";
import type { CourtCode } from "@/types/database";
import type { AdditionalTrackedMatch } from "@/types";
import { getCourtByCode } from "@/config/courts";
import { isSafeHttpUrl, sanitizePlainText } from "@/lib/utils/sanitize";

/**
 * COURT PORTAL ADAPTER ARCHITECTURE
 * ----------------------------------------------------------------------------
 * Verified Public Portal Status:
 * 1. Lahore High Court (LHC):
 *    - Official Public Portal: https://data.lhc.gov.pk/case_management/last_hearing_status
 *    - Verified Zero-CAPTCHA Public HTML Endpoints:
 *      • Last Hearing Status:  https://data.lhc.gov.pk/dynamic/case_status_result.php
 *      • Regular Cause List:   https://data.lhc.gov.pk/dynamic/cause_list_regular_result.php
 *      • Urgent Cause List:    https://data.lhc.gov.pk/dynamic/cause_list_urgent2_result.php
 * 2. Supreme Court of Pakistan (SCP):
 *    - Official Online Case Portal: https://scp.gov.pk/OnlineCaseInformation (reCAPTCHA-protected for archive search)
 *    - Verified Public Active Cause List: https://scp.gov.pk/CauseListSearch
 *      (Publicly serves active Supreme Court cause lists in #MainContent_hfJsonData on GET — no CAPTCHA bypass.)
 * 3. District & Sessions Courts Lahore (DSC_LHR):
 *    - Official Public Portal: https://dsj.punjab.gov.pk/
 *    - Protected by human CAPTCHA on search & cause-list forms — automated scraping
 *      is NOT performed. Returns clerk-maintained Supabase records + official link.
 *
 * All external lookups respect a strict timeout, validate responses, abort if
 * blocked, and remain overridable via server-only environment variables.
 */

export interface CourtLookupRequest {
  court: CourtCode;
  caseNumber: string;
  year: string;
}

export interface ParsedCourtCaseData {
  caseTitle: string | null;
  petitionerVsRespondent: string | null;
  nextHearingDate: string | null;
  benchJudge: string | null;
  caseStatus: string | null;
  resolvedCourtCode?: CourtCode;
  additionalMatches?: AdditionalTrackedMatch[];
}

export interface CourtAdapterResult {
  attempted: boolean;
  success: boolean;
  reason:
    | "live_parsed"
    | "disabled_by_config"
    | "endpoint_unconfigured"
    | "captcha_or_blocked"
    | "http_error"
    | "timeout"
    | "invalid_html"
    | "case_not_found_in_html";
  officialPortalUrl: string | null;
  data: ParsedCourtCaseData | null;
}

const DEFAULT_VERIFIED_PORTAL_URLS: Record<CourtCode, string | null> = {
  LHC: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  LHC_MULTAN: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  LHC_RAWALPINDI: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  LHC_BAHAWALPUR: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  SCP: "https://scp.gov.pk/OnlineCaseInformation",
  FCC: null,
  DSC_LHR: "https://dsj.punjab.gov.pk/",
  BOR: null,
  PCD_SECRETARY: null,
  RACS: null,
  RCS: null,
  DRCS: null,
  CRCS: null,
  ARCS: null,
  SESSION_COURT: "https://dsj.punjab.gov.pk/",
  CIVIL_COURT: "https://dsj.punjab.gov.pk/",
  DISTRICT_COURT: "https://dsj.punjab.gov.pk/",
  MODEL_TOWN_COURT: "https://dsj.punjab.gov.pk/",
  JUDICIAL_COMPLEX: "https://dsj.punjab.gov.pk/",
  DEFAMATION_TRIBUNAL: null,
  LABOUR_COURT: null,
  PST: null,
  FST: null,
  DRUGS_COURT: null,
  OTHER_COURTS: null,
};

const DEFAULT_VERIFIED_LOOKUP_ENDPOINTS: Record<CourtCode, string | null> = {
  // Verified publicly accessible, zero-CAPTCHA LHC Case Management HTML endpoint
  LHC: "https://data.lhc.gov.pk/dynamic/case_status_result.php",
  LHC_MULTAN: "https://data.lhc.gov.pk/dynamic/case_status_result.php",
  LHC_RAWALPINDI: "https://data.lhc.gov.pk/dynamic/case_status_result.php",
  LHC_BAHAWALPUR: "https://data.lhc.gov.pk/dynamic/case_status_result.php",
  // Verified public SCP Cause List page serving active benches JSON on GET
  SCP: "https://scp.gov.pk/CauseListSearch",
  // District/Sessions/Cooperative/Tribunal courts are CAPTCHA-protected or clerk-maintained
  FCC: null,
  DSC_LHR: null,
  BOR: null,
  PCD_SECRETARY: null,
  RACS: null,
  RCS: null,
  DRCS: null,
  CRCS: null,
  ARCS: null,
  SESSION_COURT: null,
  CIVIL_COURT: null,
  DISTRICT_COURT: null,
  MODEL_TOWN_COURT: null,
  JUDICIAL_COMPLEX: null,
  DEFAMATION_TRIBUNAL: null,
  LABOUR_COURT: null,
  PST: null,
  FST: null,
  DRUGS_COURT: null,
  OTHER_COURTS: null,
};

const LHC_REGULAR_CAUSE_LIST_ENDPOINT =
  "https://data.lhc.gov.pk/dynamic/cause_list_regular_result.php";
const LHC_URGENT_CAUSE_LIST_ENDPOINT =
  "https://data.lhc.gov.pk/dynamic/cause_list_urgent2_result.php";

interface CourtSelectorProfile {
  caseTitleSelectors: string[];
  partiesSelectors: string[];
  nextHearingSelectors: string[];
  benchSelectors: string[];
  statusSelectors: string[];
}

export interface CourtPortalAdapter {
  courtCode: CourtCode;
  getOfficialPortalUrl: () => string | null;
  getLookupEndpoint: () => string | null;
  selectorProfile: CourtSelectorProfile;
}

const DEFAULT_TABLE_FALLBACK_SELECTORS: CourtSelectorProfile = {
  caseTitleSelectors: ["[data-field='case-title']", ".case-title"],
  partiesSelectors: ["[data-field='parties']", ".case-parties"],
  nextHearingSelectors: ["[data-field='next-hearing']", ".next-hearing-date"],
  benchSelectors: ["[data-field='bench']", ".bench-judge"],
  statusSelectors: ["[data-field='status']", ".case-status"],
};

function readSafeEnvUrl(key: string): string | null {
  const value = process.env[key]?.trim();
  if (!value || !isSafeHttpUrl(value)) {
    return null;
  }
  return value;
}

function buildCourtAdapter(courtCode: CourtCode): CourtPortalAdapter {
  const courtDef = getCourtByCode(courtCode);
  return {
    courtCode,
    getOfficialPortalUrl: () =>
      readSafeEnvUrl(courtDef.portalUrlEnvKey) ??
      DEFAULT_VERIFIED_PORTAL_URLS[courtCode],
    getLookupEndpoint: () =>
      readSafeEnvUrl(courtDef.lookupEndpointEnvKey) ??
      DEFAULT_VERIFIED_LOOKUP_ENDPOINTS[courtCode],
    selectorProfile: DEFAULT_TABLE_FALLBACK_SELECTORS,
  };
}

export function getCourtAdapter(court: CourtCode): CourtPortalAdapter {
  return buildCourtAdapter(court);
}

function detectCaptchaOrAccessRestriction(html: string): boolean {
  const lower = html.toLowerCase();
  const blockSignals = [
    "g-recaptcha",
    "h-captcha",
    "cf-turnstile",
    "verify you are human",
    "access denied",
    "cloudflare ray id",
  ];
  return blockSignals.some((signal) => lower.includes(signal));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const REQUEST_TIMEOUT_MS = 10000;

async function fetchHtml(
  url: string,
  options?: { allowRecaptchaScriptOnPublicGet?: boolean }
): Promise<
  { ok: true; html: string } | { ok: false; reason: CourtAdapterResult["reason"] }
> {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent":
          "Mozilla/5.0 (compatible; RehmatLawAssociates-CaseTracker/1.0; +https://rla-eight.vercel.app)",
      },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        ok: false,
        reason:
          response.status === 403 || response.status === 429
            ? "captcha_or_blocked"
            : "http_error",
      };
    }

    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml")
    ) {
      return { ok: false, reason: "invalid_html" };
    }

    const html = await response.text();
    if (!html || html.length < 40 || !html.includes("<")) {
      return { ok: false, reason: "invalid_html" };
    }

    if (
      !options?.allowRecaptchaScriptOnPublicGet &&
      detectCaptchaOrAccessRestriction(html)
    ) {
      return { ok: false, reason: "captcha_or_blocked" };
    }

    return { ok: true, html };
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return { ok: false, reason: isTimeout ? "timeout" : "http_error" };
  }
}

// ============================================================================
// 1. LAHORE HIGH COURT (LHC) VERIFIED MULTI-SOURCE ADAPTER
// ============================================================================

const LHC_BENCH_LABELS: Record<"L" | "R" | "M" | "B", string> = {
  L: "Lahore",
  R: "Rawalpindi",
  M: "Multan",
  B: "Bahawalpur",
};

/**
 * Formats user case input into Lahore High Court's native `caseNumber` token.
 * Examples:
 *  - caseNumber="62386/26", year="2026"    -> "62386/26"
 *  - caseNumber="62386", year="2026"       -> "62386/26"
 *  - caseNumber="W.P. 12470", year="2021"  -> "12470/21"
 *  - caseNumber="CM/1/62386", year="2026"  -> "CM/1/62386/26"
 */
function buildLhcSearchToken(caseNumber: string, year: string): string {
  const cleaned = caseNumber.trim().replace(/\s+/g, " ");

  // Preserve explicit CM prefix if user typed "CM/1/62386/26" or "CM/1/62386"
  const cmWithYear = cleaned.match(/^(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i);
  if (cmWithYear && cmWithYear[1] && cmWithYear[2]) {
    const shortYr = cmWithYear[2].slice(-2);
    return `${cmWithYear[1].toUpperCase()}/${shortYr}`;
  }

  const cmWithoutYear = cleaned.match(/^(CM\/\d+\/\d+)$/i);
  if (cmWithoutYear && cmWithoutYear[1]) {
    const shortYr = year.trim().slice(-2);
    return shortYr.length === 2
      ? `${cmWithoutYear[1].toUpperCase()}/${shortYr}`
      : cmWithoutYear[1].toUpperCase();
  }

  // If user already included "/YY" or "/YYYY" (e.g. "62386/26" or "12470/2021")
  const explicitYearMatch = cleaned.match(/(\d+)\s*\/\s*(\d{2,4})$/);
  if (explicitYearMatch && explicitYearMatch[1] && explicitYearMatch[2]) {
    const shortYr = explicitYearMatch[2].slice(-2);
    return `${explicitYearMatch[1]}/${shortYr}`;
  }

  // Otherwise combine the last numeric sequence with 2-digit year suffix
  const allDigitGroups = cleaned.match(/\d+/g);
  const lastDigits = allDigitGroups?.[allDigitGroups.length - 1];
  const shortYear = year.trim().slice(-2);
  if (lastDigits && shortYear.length === 2) {
    return `${lastDigits}/${shortYear}`;
  }

  return cleaned;
}

interface LhcLastHearingRow {
  caseTitle: string;
  petitionerVsRespondent: string;
  benchJudge: string;
  rawDate: string;
  hearingDate: string;
  caseStatus: string;
  location: string;
}

interface LhcCauseListRow {
  caseTitle: string;
  caseNo: string;
  petitionerVsRespondent: string;
  benchJudge: string;
  rawDate: string;
  hearingDate: string;
  listLabel: "Urgent" | "Regular";
  lawyers: string;
  remarks: string;
  location: string;
}

/**
 * Parses LHC Last Hearing Status HTML (`case_status_result.php`).
 */
function parseLhcLastHearingRows(
  html: string,
  searchToken: string
): LhcLastHearingRow[] {
  const $ = cheerio.load(html);
  let currentJudge = "";
  const allRows: LhcLastHearingRow[] = [];

  $("table").each((_, tableEl) => {
    const headingText = sanitizePlainText($(tableEl).find("th h3").first().text());
    if (headingText) {
      currentJudge = headingText;
      return;
    }

    const firstRow = $(tableEl).find("tr").first();
    const cells = firstRow.find("td");
    if (cells.length < 5) return;

    const caseCellHtml = $(cells[0]).html() ?? "";
    const caseTitle = sanitizePlainText(
      cheerio.load(caseCellHtml.replace(/<br\s*\/?>/gi, " ")).text()
    ).replace(/\s+/g, " ");
    const location = sanitizePlainText($(cells[1]).text());
    const parties = sanitizePlainText($(cells[2]).text());
    const rawDate = sanitizePlainText($(cells[3]).text());
    const shortResult = sanitizePlainText($(cells[4]).text());

    if (!caseTitle) return;

    allRows.push({
      caseTitle,
      petitionerVsRespondent: parties || "Not listed on portal",
      benchJudge: currentJudge
        ? location
          ? `${currentJudge} (${location})`
          : currentJudge
        : location || "Lahore High Court Bench",
      rawDate,
      hearingDate: rawDate
        ? `${rawDate} (Last Recorded Hearing)`
        : "Not recorded on portal",
      caseStatus: shortResult || "Recorded on LHC Portal (short order pending)",
      location: location || "Lahore",
    });
  });

  if (allRows.length === 0) return [];

  // LHC performs substring matching ("76808/26" also returns "176808/26").
  // Strictly require exact token boundary so unrelated cases are never merged.
  const exactRegex = new RegExp(`(?:^|\\s|\\/)${escapeRegExp(searchToken)}$`, "i");
  const exactMatches = allRows.filter((row) => exactRegex.test(row.caseTitle));
  if (exactMatches.length === 0) return [];

  // Prefer main case rows over miscellaneous applications ("CM/1/...")
  exactMatches.sort((a, b) => {
    const aIsCm = /\bCM\//i.test(a.caseTitle) ? 1 : 0;
    const bIsCm = /\bCM\//i.test(b.caseTitle) ? 1 : 0;
    return aIsCm - bIsCm;
  });

  return exactMatches;
}

/**
 * Parses LHC Regular & Urgent Cause List HTML (`cause_list_regular_result.php`
 * and `cause_list_urgent2_result.php`).
 */
function parseLhcCauseListRows(
  html: string,
  searchToken: string,
  listLabel: "Urgent" | "Regular",
  benchLocation: string
): LhcCauseListRow[] {
  const $ = cheerio.load(html);
  let currentDate = "";
  let currentBench = "";
  const allRows: LhcCauseListRow[] = [];

  $("table").each((_, tableEl) => {
    const thEl = $(tableEl).find("th").first();
    if (thEl.length > 0 && $(tableEl).find("th").length === 1) {
      const thHtml = thEl.html() ?? "";
      const lines = thHtml
        .split(/<br\s*\/?>/gi)
        .map((segment) => sanitizePlainText(cheerio.load(segment).text()))
        .filter((line) => line.length > 0);

      if (lines[0] && /^\d{2}-\d{2}-\d{4}$/.test(lines[0])) {
        currentDate = lines[0];
        currentBench = lines.slice(1).join(" — ");
        return;
      }
    }

    const firstRow = $(tableEl).find("tr").first();
    const cells = firstRow.find("td");
    if (cells.length < 6) return;

    const category = sanitizePlainText($(cells[1]).text());
    const caseNo = sanitizePlainText($(cells[2]).text());
    const parties = sanitizePlainText($(cells[3]).text());
    const lawyers = sanitizePlainText($(cells[4]).text());
    const remarks = sanitizePlainText($(cells[5]).text());

    if (!caseNo || !/\d/.test(caseNo)) return;

    const shortCategory = category.split(" - ").slice(0, 2).join(" — ");
    const caseTitle = shortCategory ? `${shortCategory} (${caseNo})` : caseNo;

    allRows.push({
      caseTitle,
      caseNo,
      petitionerVsRespondent: parties || "Not listed on portal",
      benchJudge: currentBench
        ? `${currentBench} (${benchLocation})`
        : `Lahore High Court Bench (${benchLocation})`,
      rawDate: currentDate,
      hearingDate: currentDate
        ? `${currentDate} (${listLabel} Cause List)`
        : `Fixed on ${listLabel} Cause List`,
      listLabel,
      lawyers,
      remarks,
      location: benchLocation,
    });
  });

  if (allRows.length === 0) return [];

  const exactRegex = new RegExp(`(?:^|\\s|\\/)${escapeRegExp(searchToken)}$`, "i");
  const exactMatches = allRows.filter((row) => exactRegex.test(row.caseNo));
  if (exactMatches.length === 0) return [];

  exactMatches.sort((a, b) => {
    const aIsCm = /\bCM\//i.test(a.caseNo) ? 1 : 0;
    const bIsCm = /\bCM\//i.test(b.caseNo) ? 1 : 0;
    return aIsCm - bIsCm;
  });

  return exactMatches;
}

function mergeLhcBenchResults(
  lastHearingRows: LhcLastHearingRow[],
  causeListRows: LhcCauseListRow[]
): ParsedCourtCaseData | null {
  if (lastHearingRows.length === 0 && causeListRows.length === 0) {
    return null;
  }

  const primaryLast = lastHearingRows[0] ?? null;
  const primaryCause = causeListRows[0] ?? null;

  const additionalMatches: AdditionalTrackedMatch[] = [];
  const seenKeys = new Set<string>();

  if (primaryLast && primaryCause) {
    const statusParts = [primaryLast.caseStatus];
    if (primaryLast.rawDate) {
      statusParts.push(`Last Hearing: ${primaryLast.rawDate}`);
    }
    statusParts.push(
      primaryCause.remarks
        ? `${primaryCause.listLabel} Cause List (${primaryCause.remarks})`
        : `Fixed on ${primaryCause.listLabel} Cause List`
    );

    seenKeys.add(primaryLast.caseTitle.toLowerCase());
    seenKeys.add(primaryCause.caseNo.toLowerCase());

    for (const row of lastHearingRows.slice(1)) {
      const key = row.caseTitle.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      additionalMatches.push({
        caseTitle: row.caseTitle,
        petitionerVsRespondent: row.petitionerVsRespondent,
        benchJudge: row.benchJudge,
        hearingDate: row.hearingDate,
        caseStatus: row.caseStatus,
        location: row.location,
      });
    }

    for (const row of causeListRows.slice(1)) {
      const key = row.caseNo.toLowerCase();
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      additionalMatches.push({
        caseTitle: row.caseTitle,
        petitionerVsRespondent: row.petitionerVsRespondent,
        benchJudge: row.benchJudge,
        hearingDate: row.hearingDate,
        caseStatus: row.remarks
          ? `${row.listLabel} Cause List (${row.remarks})`
          : `Fixed on ${row.listLabel} Cause List`,
        location: row.location,
      });
    }

    return {
      caseTitle: primaryLast.caseTitle,
      petitionerVsRespondent:
        primaryCause.petitionerVsRespondent || primaryLast.petitionerVsRespondent,
      nextHearingDate: primaryCause.hearingDate,
      benchJudge: primaryCause.benchJudge || primaryLast.benchJudge,
      caseStatus: statusParts.join(" • "),
      additionalMatches:
        additionalMatches.length > 0 ? additionalMatches.slice(0, 10) : undefined,
    };
  }

  if (primaryCause) {
    const primaryStatus = primaryCause.remarks
      ? `Fixed on LHC ${primaryCause.listLabel} Cause List (${primaryCause.remarks})`
      : `Fixed on LHC ${primaryCause.listLabel} Cause List`;

    for (const row of causeListRows.slice(1, 10)) {
      additionalMatches.push({
        caseTitle: row.caseTitle,
        petitionerVsRespondent: row.petitionerVsRespondent,
        benchJudge: row.benchJudge,
        hearingDate: row.hearingDate,
        caseStatus: row.remarks
          ? `${row.listLabel} Cause List (${row.remarks})`
          : `Fixed on ${row.listLabel} Cause List`,
        location: row.location,
      });
    }

    return {
      caseTitle: primaryCause.caseTitle,
      petitionerVsRespondent: primaryCause.petitionerVsRespondent,
      nextHearingDate: primaryCause.hearingDate,
      benchJudge: primaryCause.benchJudge,
      caseStatus: primaryCause.lawyers
        ? `${primaryStatus} • Counsel: ${primaryCause.lawyers}`
        : primaryStatus,
      additionalMatches:
        additionalMatches.length > 0 ? additionalMatches : undefined,
    };
  }

  // Only Last Hearing rows matched
  const primary = primaryLast!;
  for (const row of lastHearingRows.slice(1, 10)) {
    additionalMatches.push({
      caseTitle: row.caseTitle,
      petitionerVsRespondent: row.petitionerVsRespondent,
      benchJudge: row.benchJudge,
      hearingDate: row.hearingDate,
      caseStatus: row.caseStatus,
      location: row.location,
    });
  }

  return {
    caseTitle: primary.caseTitle,
    petitionerVsRespondent: primary.petitionerVsRespondent,
    nextHearingDate: primary.hearingDate,
    benchJudge: primary.benchJudge,
    caseStatus: primary.caseStatus,
    additionalMatches:
      additionalMatches.length > 0 ? additionalMatches : undefined,
  };
}

async function queryLhcBench(
  endpoint: string,
  bench: "L" | "R" | "M" | "B",
  searchToken: string,
  includeCauseLists: boolean
): Promise<{
  parsed: ParsedCourtCaseData | null;
  networkErrorReason: CourtAdapterResult["reason"] | null;
}> {
  const statusUrl = new URL(endpoint);
  statusUrl.searchParams.set("courtName", "All Courts");
  statusUrl.searchParams.set("bench", bench);
  statusUrl.searchParams.set("caseNumber", searchToken);
  statusUrl.searchParams.set("hearingDate", "");
  statusUrl.searchParams.set("partyName", "");

  if (!includeCauseLists) {
    const statusRes = await fetchHtml(statusUrl.toString());
    if (!statusRes.ok) {
      return { parsed: null, networkErrorReason: statusRes.reason };
    }
    const rows = parseLhcLastHearingRows(statusRes.html, searchToken);
    return {
      parsed: mergeLhcBenchResults(rows, []),
      networkErrorReason: null,
    };
  }

  const regularUrl = new URL(LHC_REGULAR_CAUSE_LIST_ENDPOINT);
  regularUrl.searchParams.set("weekDay", "0");
  regularUrl.searchParams.set("courtName", "All Courts");
  regularUrl.searchParams.set("color", "0");
  regularUrl.searchParams.set("location", "0");
  regularUrl.searchParams.set("bench", bench);
  regularUrl.searchParams.set("caseNumber", searchToken);
  regularUrl.searchParams.set("lawyerCode", "");
  regularUrl.searchParams.set("lawyerName", "");
  regularUrl.searchParams.set("partyName", "");
  regularUrl.searchParams.set("lawyer_cnic", "");
  regularUrl.searchParams.set("lawyer_mobile", "");

  const urgentUrl = new URL(LHC_URGENT_CAUSE_LIST_ENDPOINT);
  urgentUrl.searchParams.set("courtName", "All Courts");
  urgentUrl.searchParams.set("bench", bench);
  urgentUrl.searchParams.set("location", "0");
  urgentUrl.searchParams.set("caseNumber", searchToken);
  urgentUrl.searchParams.set("lawyerCode", "");
  urgentUrl.searchParams.set("lawyerName", "");
  urgentUrl.searchParams.set("partyName", "");
  urgentUrl.searchParams.set("lawyer_cnic", "");
  urgentUrl.searchParams.set("lawyer_mobile", "");

  const [statusRes, urgentRes, regularRes] = await Promise.all([
    fetchHtml(statusUrl.toString()),
    fetchHtml(urgentUrl.toString()),
    fetchHtml(regularUrl.toString()),
  ]);

  if (!statusRes.ok && !urgentRes.ok && !regularRes.ok) {
    return { parsed: null, networkErrorReason: statusRes.reason };
  }

  const benchLocation = LHC_BENCH_LABELS[bench];
  const lastHearingRows = statusRes.ok
    ? parseLhcLastHearingRows(statusRes.html, searchToken)
    : [];
  const urgentRows = urgentRes.ok
    ? parseLhcCauseListRows(urgentRes.html, searchToken, "Urgent", benchLocation)
    : [];
  const regularRows = regularRes.ok
    ? parseLhcCauseListRows(regularRes.html, searchToken, "Regular", benchLocation)
    : [];

  // Prefer urgent cause list ahead of regular cause list when both exist
  const causeListRows = [...urgentRows, ...regularRows];
  return {
    parsed: mergeLhcBenchResults(lastHearingRows, causeListRows),
    networkErrorReason: null,
  };
}

// ============================================================================
// 2. SUPREME COURT OF PAKISTAN (SCP) PUBLIC CAUSE LIST ADAPTER
// ============================================================================

interface ScpCauseListCaseItem {
  SNoDisp?: string;
  CaseNo?: string;
  PartiesName?: string;
  LawyersName?: string;
  FixTime?: string;
}

interface ScpCauseListSubGroup {
  SubHeader?: string;
  Cases?: ScpCauseListCaseItem[];
}

interface ScpCauseListGroup {
  Header?: string;
  SubGroups?: ScpCauseListSubGroup[];
}

interface ScpCauseListPayload {
  Groups?: ScpCauseListGroup[];
}

interface FlatScpCauseListEntry {
  caseNo: string;
  compactCaseNo: string;
  numericPart: string;
  branchSuffix: string;
  yearPart: string;
  parties: string;
  lawyers: string;
  benchHeader: string;
  hearingDate: string;
  causeListCode: string;
  fixTime: string;
  srNo: string;
}

const SCP_CACHE_TTL_MS = 10 * 60 * 1000;
let scpCauseListCache: {
  fetchedAt: number;
  entries: FlatScpCauseListEntry[];
} | null = null;

function compactCaseIdentifier(val: string): string {
  return val.replace(/[\s.]+/g, "").toUpperCase();
}

function parseScpCauseListEntries(html: string): FlatScpCauseListEntry[] | null {
  const $ = cheerio.load(html);
  const rawJson = $("#MainContent_hfJsonData").attr("value");
  if (!rawJson) return null;

  try {
    const parsed = JSON.parse(rawJson) as ScpCauseListPayload;
    if (!parsed || !Array.isArray(parsed.Groups)) return null;

    const entries: FlatScpCauseListEntry[] = [];

    for (const group of parsed.Groups) {
      const benchHeader = sanitizePlainText(
        (group.Header ?? "").replace(/\r?\n+/g, " — ")
      );

      for (const subGroup of group.SubGroups ?? []) {
        const subLines = (subGroup.SubHeader ?? "")
          .split(/\r?\n/)
          .map((line) => sanitizePlainText(line))
          .filter(Boolean);
        const hearingDate = subLines[0] ?? "";
        const causeListCode = subLines[1] ?? "";

        for (const item of subGroup.Cases ?? []) {
          const caseNo = sanitizePlainText(
            (item.CaseNo ?? "").replace(/\r?\n+/g, " ")
          );
          if (!caseNo) continue;

          const numYearMatch = caseNo.match(
            /(\d+)(?:-([A-Z]))?\s*\/\s*(\d{4})$/i
          );
          entries.push({
            caseNo,
            compactCaseNo: compactCaseIdentifier(caseNo),
            numericPart: numYearMatch?.[1] ?? "",
            branchSuffix: (numYearMatch?.[2] ?? "").toUpperCase(),
            yearPart: numYearMatch?.[3] ?? "",
            parties: sanitizePlainText(
              (item.PartiesName ?? "").replace(/\r?\n+/g, " ")
            ),
            lawyers: sanitizePlainText(
              (item.LawyersName ?? "").replace(/\r?\n+/g, "; ")
            ),
            benchHeader: benchHeader || "Supreme Court of Pakistan Bench",
            hearingDate,
            causeListCode,
            fixTime: sanitizePlainText(item.FixTime ?? ""),
            srNo: sanitizePlainText(item.SNoDisp ?? ""),
          });
        }
      }
    }

    return entries;
  } catch {
    return null;
  }
}

async function fetchScpCauseListCase(
  endpoint: string,
  req: CourtLookupRequest,
  officialPortalUrl: string | null
): Promise<CourtAdapterResult> {
  let entries: FlatScpCauseListEntry[] | null = null;

  if (
    scpCauseListCache &&
    Date.now() - scpCauseListCache.fetchedAt < SCP_CACHE_TTL_MS
  ) {
    entries = scpCauseListCache.entries;
  } else {
    const res = await fetchHtml(endpoint, {
      allowRecaptchaScriptOnPublicGet: true,
    });
    if (!res.ok) {
      console.warn(`[CourtTracker] SCP cause-list lookup failed: ${res.reason}`);
      return {
        attempted: true,
        success: false,
        reason: res.reason,
        officialPortalUrl,
        data: null,
      };
    }

    entries = parseScpCauseListEntries(res.html);
    if (!entries) {
      return {
        attempted: true,
        success: false,
        reason: "invalid_html",
        officialPortalUrl,
        data: null,
      };
    }

    scpCauseListCache = { fetchedAt: Date.now(), entries };
  }

  const cleanedInput = req.caseNumber.trim();
  const compactQueryWithYear = compactCaseIdentifier(
    cleanedInput.includes("/") ? cleanedInput : `${cleanedInput}/${req.year}`
  );
  const inputNumBranchMatch = cleanedInput.match(/(\d+)(?:-([A-Z]))?(?:\s*\/\s*\d{2,4})?$/i);
  const queryNum = inputNumBranchMatch?.[1] ?? "";
  const queryBranch = (inputNumBranchMatch?.[2] ?? "").toUpperCase();
  const queryYear = req.year.trim();

  // 1) Exact compact match (e.g. "CPLA1283/2026" === "CPLA1283/2026")
  let matches = entries.filter(
    (entry) => entry.compactCaseNo === compactQueryWithYear
  );

  // 2) Fallback: match by exact case number + optional registry branch + 4-digit year
  if (matches.length === 0 && queryNum) {
    matches = entries.filter((entry) => {
      if (entry.numericPart !== queryNum) return false;
      if (queryYear && entry.yearPart && entry.yearPart !== queryYear) return false;
      if (queryBranch && entry.branchSuffix !== queryBranch) return false;
      return true;
    });
  }

  if (matches.length === 0) {
    return {
      attempted: true,
      success: false,
      reason: "case_not_found_in_html",
      officialPortalUrl,
      data: null,
    };
  }

  const primary = matches[0]!;
  const formatHearing = (e: FlatScpCauseListEntry) => {
    const parts: string[] = [];
    if (e.hearingDate) parts.push(e.hearingDate);
    if (e.fixTime) parts.push(`at ${e.fixTime}`);
    if (e.causeListCode) parts.push(`(${e.causeListCode})`);
    return parts.join(" ") || "Fixed on Supreme Court Cause List";
  };

  const formatStatus = (e: FlatScpCauseListEntry) => {
    const sr = e.srNo ? `Sr. No. ${e.srNo}` : "Fixed";
    return `Fixed on Supreme Court Cause List (${sr})`;
  };

  const additionalMatches: AdditionalTrackedMatch[] = matches
    .slice(1, 10)
    .map((m) => ({
      caseTitle: m.caseNo,
      petitionerVsRespondent: m.parties || "Not listed on portal",
      benchJudge: m.benchHeader,
      hearingDate: formatHearing(m),
      caseStatus: formatStatus(m),
      location: "Supreme Court of Pakistan",
    }));

  return {
    attempted: true,
    success: true,
    reason: "live_parsed",
    officialPortalUrl,
    data: {
      caseTitle: primary.caseNo,
      petitionerVsRespondent: primary.parties || "Not listed on portal",
      nextHearingDate: formatHearing(primary),
      benchJudge: primary.benchHeader,
      caseStatus: formatStatus(primary),
      additionalMatches:
        additionalMatches.length > 0 ? additionalMatches : undefined,
    },
  };
}

// ============================================================================
// 3. GENERIC ADAPTER HELPERS & MAIN ENTRYPOINT
// ============================================================================

function extractBySelectors(
  $: cheerio.CheerioAPI,
  selectors: string[]
): string | null {
  for (const selector of selectors) {
    const text = sanitizePlainText($(selector).first().text());
    if (text.length > 0) {
      return text.slice(0, 300);
    }
  }
  return null;
}

function extractByTableLabel(
  $: cheerio.CheerioAPI,
  labelPatterns: RegExp[]
): string | null {
  let matchedValue: string | null = null;

  $("tr").each((_, row) => {
    if (matchedValue) return;
    const cells = $(row).find("th, td");
    if (cells.length < 2) return;

    const labelText = sanitizePlainText($(cells[0]).text());
    const valueText = sanitizePlainText($(cells[1]).text());
    if (!labelText || !valueText) return;

    if (labelPatterns.some((pattern) => pattern.test(labelText))) {
      matchedValue = valueText.slice(0, 300);
    }
  });

  return matchedValue;
}

export async function fetchLiveCourtCase(
  req: CourtLookupRequest
): Promise<CourtAdapterResult> {
  const adapter = getCourtAdapter(req.court);
  const officialPortalUrl = adapter.getOfficialPortalUrl();

  // Explicitly respect COURT_PORTAL_LIVE_ENABLED="false" if administrator disables live lookup
  if (process.env.COURT_PORTAL_LIVE_ENABLED === "false") {
    return {
      attempted: false,
      success: false,
      reason: "disabled_by_config",
      officialPortalUrl,
      data: null,
    };
  }

  const endpoint = adapter.getLookupEndpoint();
  if (!endpoint) {
    return {
      attempted: false,
      success: false,
      reason: "endpoint_unconfigured",
      officialPortalUrl,
      data: null,
    };
  }

  const courtDef = getCourtByCode(req.court);

  // 1) Lahore High Court — supports Principal Seat (LHC), Multan Bench (LHC_MULTAN),
  //    Rawalpindi Bench (LHC_RAWALPINDI), and Bahawalpur Bench (LHC_BAHAWALPUR)
  //    across Last Hearing + Urgent + Regular Cause Lists.
  if (
    req.court === "LHC" ||
    req.court === "LHC_MULTAN" ||
    req.court === "LHC_RAWALPINDI" ||
    req.court === "LHC_BAHAWALPUR"
  ) {
    const searchToken = buildLhcSearchToken(req.caseNumber, req.year);

    if (
      req.court === "LHC_MULTAN" ||
      req.court === "LHC_RAWALPINDI" ||
      req.court === "LHC_BAHAWALPUR"
    ) {
      const targetBench =
        req.court === "LHC_MULTAN"
          ? "M"
          : req.court === "LHC_RAWALPINDI"
            ? "R"
            : "B";
      const benchResult = await queryLhcBench(
        endpoint,
        targetBench,
        searchToken,
        true
      );
      if (benchResult.parsed) {
        return {
          attempted: true,
          success: true,
          reason: "live_parsed",
          officialPortalUrl,
          data: benchResult.parsed,
        };
      }
      if (benchResult.networkErrorReason) {
        return {
          attempted: true,
          success: false,
          reason: benchResult.networkErrorReason,
          officialPortalUrl,
          data: null,
        };
      }
      return {
        attempted: true,
        success: false,
        reason: "case_not_found_in_html",
        officialPortalUrl,
        data: null,
      };
    }

    const lahoreResult = await queryLhcBench(endpoint, "L", searchToken, true);
    if (lahoreResult.parsed) {
      return {
        attempted: true,
        success: true,
        reason: "live_parsed",
        officialPortalUrl,
        data: lahoreResult.parsed,
      };
    }

    if (lahoreResult.networkErrorReason) {
      console.warn(
        `[CourtTracker] LHC Lahore bench lookup failed: ${lahoreResult.networkErrorReason}`
      );
      return {
        attempted: true,
        success: false,
        reason: lahoreResult.networkErrorReason,
        officialPortalUrl,
        data: null,
      };
    }

    // Check remaining regional benches (R, M, B) in parallel
    const regionalBenches = ["R", "M", "B"] as const;
    const regionalResults = await Promise.all(
      regionalBenches.map(async (bench) => ({
        bench,
        result: await queryLhcBench(endpoint, bench, searchToken, true),
      }))
    );

    const matchedRegional = regionalResults.find((r) => r.result.parsed !== null);
    if (matchedRegional?.result.parsed) {
      const resolvedCourtCode: CourtCode =
        matchedRegional.bench === "R"
          ? "LHC_RAWALPINDI"
          : matchedRegional.bench === "M"
            ? "LHC_MULTAN"
            : matchedRegional.bench === "B"
              ? "LHC_BAHAWALPUR"
              : "LHC";

      return {
        attempted: true,
        success: true,
        reason: "live_parsed",
        officialPortalUrl,
        data: {
          ...matchedRegional.result.parsed,
          resolvedCourtCode,
        },
      };
    }

    return {
      attempted: true,
      success: false,
      reason: "case_not_found_in_html",
      officialPortalUrl,
      data: null,
    };
  }

  // 2) Supreme Court of Pakistan — Public Active Cause List lookup (scp.gov.pk/CauseListSearch)
  if (
    req.court === "SCP" &&
    endpoint.toLowerCase().includes("scp.gov.pk/causelistsearch")
  ) {
    return fetchScpCauseListCase(endpoint, req, officialPortalUrl);
  }

  // 3) Generic adapter for any admin-configured custom permitted endpoint (SCP / DSC_LHR)
  const targetUrl = new URL(endpoint);
  targetUrl.searchParams.set("caseNumber", req.caseNumber);
  targetUrl.searchParams.set("year", req.year);

  const res = await fetchHtml(targetUrl.toString());
  if (!res.ok) {
    console.warn(`[CourtTracker] ${courtDef.shortName} lookup failed: ${res.reason}`);
    return {
      attempted: true,
      success: false,
      reason: res.reason,
      officialPortalUrl,
      data: null,
    };
  }

  const $ = cheerio.load(res.html);
  const selectors = adapter.selectorProfile;

  const parsed: ParsedCourtCaseData = {
    caseTitle:
      extractBySelectors($, selectors.caseTitleSelectors) ??
      extractByTableLabel($, [/case\s*title/i, /^title$/i]),
    petitionerVsRespondent:
      extractBySelectors($, selectors.partiesSelectors) ??
      extractByTableLabel($, [/petitioner/i, /parties/i, /versus|vs\.?/i]),
    nextHearingDate:
      extractBySelectors($, selectors.nextHearingSelectors) ??
      extractByTableLabel($, [/next\s*(hearing|date)/i, /fixation\s*date/i]),
    benchJudge:
      extractBySelectors($, selectors.benchSelectors) ??
      extractByTableLabel($, [/bench/i, /judge/i, /hon['’]?ble/i]),
    caseStatus:
      extractBySelectors($, selectors.statusSelectors) ??
      extractByTableLabel($, [/case\s*status/i, /^status$/i, /stage/i]),
  };

  const hasMeaningfulFields = Boolean(
    parsed.caseTitle ||
      parsed.petitionerVsRespondent ||
      parsed.nextHearingDate ||
      parsed.caseStatus
  );

  if (!hasMeaningfulFields) {
    return {
      attempted: true,
      success: false,
      reason: "case_not_found_in_html",
      officialPortalUrl,
      data: null,
    };
  }

  return {
    attempted: true,
    success: true,
    reason: "live_parsed",
    officialPortalUrl,
    data: parsed,
  };
}
