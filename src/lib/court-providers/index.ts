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
 *    - Verified Public HTML Lookup Endpoint (no CAPTCHA, no login):
 *      https://data.lhc.gov.pk/dynamic/case_status_result.php
 * 2. Supreme Court of Pakistan (SCP):
 *    - Official Public Portal: https://www.supremecourt.gov.pk/online-case-search/
 *    - Protected by WAF/403 anti-bot controls — automated scraping is NOT
 *      performed. Returns clerk-maintained Supabase records + official link.
 * 3. District & Sessions Courts Lahore (DSC_LHR):
 *    - Official Public Portal: https://dsj.punjab.gov.pk/
 *    - Protected by CAPTCHA — automated scraping is NOT performed. Returns
 *      clerk-maintained Supabase records + official link.
 *
 * All external lookups respect an 8-second timeout, validate HTML responses,
 * abort immediately if CAPTCHA/anti-bot signals appear, and remain overridable
 * via server-only environment variables.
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

const DEFAULT_VERIFIED_PORTAL_URLS: Record<CourtCode, string> = {
  LHC: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  SCP: "https://www.supremecourt.gov.pk/online-case-search/",
  DSC_LHR: "https://dsj.punjab.gov.pk/",
};

const DEFAULT_VERIFIED_LOOKUP_ENDPOINTS: Record<CourtCode, string | null> = {
  // Verified publicly accessible, zero-CAPTCHA LHC Case Management HTML endpoint
  LHC: "https://data.lhc.gov.pk/dynamic/case_status_result.php",
  // SCP (WAF-protected) and DSJ Lahore (CAPTCHA-protected) are never scraped automatically
  SCP: null,
  DSC_LHR: null,
};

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

const ADAPTERS: Record<CourtCode, CourtPortalAdapter> = {
  LHC: {
    courtCode: "LHC",
    getOfficialPortalUrl: () =>
      readSafeEnvUrl("COURT_LHC_PORTAL_URL") ?? DEFAULT_VERIFIED_PORTAL_URLS.LHC,
    getLookupEndpoint: () =>
      readSafeEnvUrl("COURT_LHC_LOOKUP_ENDPOINT") ??
      DEFAULT_VERIFIED_LOOKUP_ENDPOINTS.LHC,
    selectorProfile: DEFAULT_TABLE_FALLBACK_SELECTORS,
  },
  SCP: {
    courtCode: "SCP",
    getOfficialPortalUrl: () =>
      readSafeEnvUrl("COURT_SCP_PORTAL_URL") ?? DEFAULT_VERIFIED_PORTAL_URLS.SCP,
    getLookupEndpoint: () =>
      readSafeEnvUrl("COURT_SCP_LOOKUP_ENDPOINT") ??
      DEFAULT_VERIFIED_LOOKUP_ENDPOINTS.SCP,
    selectorProfile: DEFAULT_TABLE_FALLBACK_SELECTORS,
  },
  DSC_LHR: {
    courtCode: "DSC_LHR",
    getOfficialPortalUrl: () =>
      readSafeEnvUrl("COURT_DSC_LHR_PORTAL_URL") ??
      DEFAULT_VERIFIED_PORTAL_URLS.DSC_LHR,
    getLookupEndpoint: () =>
      readSafeEnvUrl("COURT_DSC_LHR_LOOKUP_ENDPOINT") ??
      DEFAULT_VERIFIED_LOOKUP_ENDPOINTS.DSC_LHR,
    selectorProfile: DEFAULT_TABLE_FALLBACK_SELECTORS,
  },
};

export function getCourtAdapter(court: CourtCode): CourtPortalAdapter {
  return ADAPTERS[court];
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

/**
 * Formats user case input into Lahore High Court's native `caseNumber` token.
 * Examples:
 *  - caseNumber="12470/21", year="2026" -> "12470/21"
 *  - caseNumber="12470", year="2021"    -> "12470/21"
 *  - caseNumber="W.P. 12470", year="2021" -> "12470/21"
 */
function buildLhcSearchToken(caseNumber: string, year: string): string {
  const cleaned = caseNumber.trim().replace(/\s+/g, " ");

  // If user already included "/YY" or "/YYYY" (e.g. "12470/21" or "12470/2021")
  const explicitYearMatch = cleaned.match(/(\d+)\s*\/\s*(\d{2,4})$/);
  if (explicitYearMatch && explicitYearMatch[1] && explicitYearMatch[2]) {
    const shortYr =
      explicitYearMatch[2].length === 4
        ? explicitYearMatch[2].slice(-2)
        : explicitYearMatch[2];
    return `${explicitYearMatch[1]}/${shortYr}`;
  }

  // Otherwise combine numeric part with 2-digit year suffix
  const digitsMatch = cleaned.match(/(\d+)/);
  const shortYear = year.trim().slice(-2);
  if (digitsMatch && digitsMatch[1] && shortYear.length === 2) {
    return `${digitsMatch[1]}/${shortYear}`;
  }

  return cleaned;
}

/**
 * Parses Lahore High Court's verified HTML structure from
 * `https://data.lhc.gov.pk/dynamic/case_status_result.php`.
 *
 * Verified layout:
 *   <table><tr><th><h3>Judge / Bench Name</h3></th></tr></table>
 *   <table><tr><th>Case #</th><th>Location</th><th>Title</th><th>Last Hearing Date</th><th>Short Result</th></tr></table>
 *   <table><tr><td>Category<br/>Number/YY</td><td>Location</td><td>Party A Vs Party B</td><td>DD-MM-YYYY</td><td>Short Result</td></tr></table>
 */
function parseLhcCaseStatusHtml(
  html: string,
  searchToken: string
): ParsedCourtCaseData | null {
  const $ = cheerio.load(html);
  let currentJudge = "";
  const allRows: AdditionalTrackedMatch[] = [];

  $("table").each((_, tableEl) => {
    const headingText = sanitizePlainText($(tableEl).find("th h3").first().text());
    if (headingText) {
      currentJudge = headingText;
      return;
    }

    const firstRow = $(tableEl).find("tr").first();
    const cells = firstRow.find("td");
    if (cells.length < 5) return;

    // Replace <br> with space so "Crl. Appeal<BR/>12470/21" becomes "Crl. Appeal 12470/21"
    const caseCellHtml = $(cells[0]).html() ?? "";
    const caseTitle = sanitizePlainText(
      cheerio.load(caseCellHtml.replace(/<br\s*\/?>/gi, " ")).text()
    ).replace(/\s+/g, " ");
    const location = sanitizePlainText($(cells[1]).text());
    const parties = sanitizePlainText($(cells[2]).text());
    const hearingDate = sanitizePlainText($(cells[3]).text());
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
      hearingDate: hearingDate
        ? `${hearingDate} (Last Recorded Hearing)`
        : "Not recorded on portal",
      caseStatus: shortResult || "Recorded on LHC Portal (short order pending)",
      location: location || "Lahore",
    });
  });

  if (allRows.length === 0) {
    return null;
  }

  // LHC does substring matching ("100/26" returns "6100/26" too). Prioritize exact number boundaries.
  const exactRegex = new RegExp(`(?:^|\\s)${escapeRegExp(searchToken)}$`, "i");
  const exactMatches = allRows.filter((row) => exactRegex.test(row.caseTitle));
  const prioritized = exactMatches.length > 0 ? exactMatches : allRows;

  // Prefer main case rows over miscellaneous applications ("CM/1/...") as the primary summary
  prioritized.sort((a, b) => {
    const aIsCm = /\bCM\//i.test(a.caseTitle) ? 1 : 0;
    const bIsCm = /\bCM\//i.test(b.caseTitle) ? 1 : 0;
    return aIsCm - bIsCm;
  });

  const primary = prioritized[0]!;
  const additionalMatches = prioritized.slice(1, 10);

  return {
    caseTitle: primary.caseTitle,
    petitionerVsRespondent: primary.petitionerVsRespondent,
    nextHearingDate: primary.hearingDate,
    benchJudge: primary.benchJudge,
    caseStatus: primary.caseStatus,
    additionalMatches: additionalMatches.length > 0 ? additionalMatches : undefined,
  };
}

function extractBySelectors($: cheerio.CheerioAPI, selectors: string[]): string | null {
  for (const selector of selectors) {
    const text = sanitizePlainText($(selector).first().text());
    if (text.length > 0) {
      return text.slice(0, 300);
    }
  }
  return null;
}

function extractByTableLabel($: cheerio.CheerioAPI, labelPatterns: RegExp[]): string | null {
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

const REQUEST_TIMEOUT_MS = 8000;

async function fetchHtml(url: string): Promise<{ ok: true; html: string } | { ok: false; reason: CourtAdapterResult["reason"] }> {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "RehmatLawAssociates-CaseTracker/1.0 (+public-permitted-lookup)",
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
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return { ok: false, reason: "invalid_html" };
    }

    const html = await response.text();
    if (!html || html.length < 40 || !html.includes("<")) {
      return { ok: false, reason: "invalid_html" };
    }

    if (detectCaptchaOrAccessRestriction(html)) {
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

  // Specialized verified adapter for Lahore High Court public case status endpoint
  if (req.court === "LHC") {
    const searchToken = buildLhcSearchToken(req.caseNumber, req.year);
    const benches = ["L", "R", "M", "B"] as const;

    for (const bench of benches) {
      const url = new URL(endpoint);
      url.searchParams.set("courtName", "All Courts");
      url.searchParams.set("bench", bench);
      url.searchParams.set("caseNumber", searchToken);
      url.searchParams.set("hearingDate", "");
      url.searchParams.set("partyName", "");

      const res = await fetchHtml(url.toString());
      if (!res.ok) {
        console.warn(`[CourtTracker] LHC lookup (${bench}) failed: ${res.reason}`);
        if (bench === "L") {
          return {
            attempted: true,
            success: false,
            reason: res.reason,
            officialPortalUrl,
            data: null,
          };
        }
        continue;
      }

      const parsed = parseLhcCaseStatusHtml(res.html, searchToken);
      if (parsed) {
        return {
          attempted: true,
          success: true,
          reason: "live_parsed",
          officialPortalUrl,
          data: parsed,
        };
      }
    }

    return {
      attempted: true,
      success: false,
      reason: "case_not_found_in_html",
      officialPortalUrl,
      data: null,
    };
  }

  // Generic adapter for any admin-configured custom permitted endpoint (SCP / DSC_LHR)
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
