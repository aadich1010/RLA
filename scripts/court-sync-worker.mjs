#!/usr/bin/env node
/**
 * REHMAT LAW ASSOCIATES — PAKISTAN CHAMBERS COURT SYNC WORKER
 * ----------------------------------------------------------------------------
 * Runs on the firm's Pakistan office PC (or Pakistan VPS) and processes live
 * court lookup jobs from public.court_sync_jobs in Supabase so both the
 * Vercel-hosted Admin CMS (/admin/tracker) and Client Tracker (/track-case)
 * receive real-time Lahore High Court & Supreme Court of Pakistan case data.
 *
 * Strictly queries ONLY verified zero-CAPTCHA public endpoints:
 *  - LHC Last Hearing Status, Regular Cause List, Urgent Cause List (data.lhc.gov.pk)
 *  - SCP Active Cause List (scp.gov.pk/CauseListSearch)
 *  - Never bypasses CAPTCHAs (e.g., dsj.punjab.gov.pk) or WAFs.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as cheerio from "cheerio";
import { createClient } from "@supabase/supabase-js";

const REQUEST_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 500;
const HEARTBEAT_INTERVAL_MS = 15_000;
const SCP_CACHE_TTL_MS = 10 * 60 * 1000;

const PORTAL_URLS = {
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

const COURT_NAMES = {
  LHC: "Lahore High Court",
  LHC_MULTAN: "Multan Bench (LHC)",
  LHC_RAWALPINDI: "Rawalpindi Bench (LHC)",
  LHC_BAHAWALPUR: "Bahawalpur Bench (LHC)",
  SCP: "Supreme Court of Pakistan",
  FCC: "Federal Constitutional Court",
  DSC_LHR: "District & Sessions Courts Lahore",
  BOR: "Board of Revenue (BOR)",
  PCD_SECRETARY: "PCD Secretary Court",
  RACS: "Regulatory Authority Cooperative Societies",
  RCS: "RCS Court",
  DRCS: "DRCS Court",
  CRCS: "CRCS Court",
  ARCS: "ARCS Court",
  SESSION_COURT: "Session Court",
  CIVIL_COURT: "Civil Court",
  DISTRICT_COURT: "District Court",
  MODEL_TOWN_COURT: "Model Town Court",
  JUDICIAL_COMPLEX: "Judicial Complex",
  DEFAMATION_TRIBUNAL: "Defamation Tribunal",
  LABOUR_COURT: "Labour Court",
  PST: "Punjab Service Tribunal (PST)",
  FST: "Federal Service Tribunal (FST)",
  DRUGS_COURT: "Drugs Court",
  OTHER_COURTS: "Other Courts",
};

const LHC_STATUS_ENDPOINT = "https://data.lhc.gov.pk/dynamic/case_status_result.php";
const LHC_REGULAR_ENDPOINT = "https://data.lhc.gov.pk/dynamic/cause_list_regular_result.php";
const LHC_URGENT_ENDPOINT = "https://data.lhc.gov.pk/dynamic/cause_list_urgent2_result.php";
const SCP_CAUSE_LIST_ENDPOINT = "https://scp.gov.pk/CauseListSearch";

const LHC_BENCH_LABELS = {
  L: "Lahore",
  R: "Rawalpindi",
  M: "Multan",
  B: "Bahawalpur",
};

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function isPlaceholder(val) {
  if (!val) return true;
  const t = val.trim();
  return (
    t.length === 0 ||
    t.includes("your-project-ref.supabase.co") ||
    t.includes("your-supabase-")
  );
}

function sanitizePlainText(input) {
  return String(input || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function escapeRegExp(val) {
  return val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function log(msg) {
  const ts = new Date().toLocaleTimeString("en-GB", { hour12: false });
  console.log(`[${ts}] ${msg}`);
}

async function fetchHtml(url, { allowRecaptchaScriptOnPublicGet = false } = {}) {
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent":
          "Mozilla/5.0 (compatible; RehmatLawAssociates-CaseTracker/1.0)",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      return {
        ok: false,
        reason: res.status === 403 || res.status === 429 ? "captcha_or_blocked" : "http_error",
      };
    }

    const html = await res.text();
    if (!html || html.length < 40 || !html.includes("<")) {
      return { ok: false, reason: "invalid_html" };
    }

    if (!allowRecaptchaScriptOnPublicGet) {
      const lower = html.toLowerCase();
      if (
        ["g-recaptcha", "h-captcha", "cf-turnstile", "verify you are human", "access denied"].some(
          (sig) => lower.includes(sig)
        )
      ) {
        return { ok: false, reason: "captcha_or_blocked" };
      }
    }

    return { ok: true, html };
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return { ok: false, reason: isTimeout ? "timeout" : "http_error" };
  }
}

// ----------------------------------------------------------------------------
// LHC PARSER (Last Hearing + Urgent Cause List + Regular Cause List)
// ----------------------------------------------------------------------------
function buildLhcSearchToken(caseNumber, year) {
  const cleaned = caseNumber.trim().replace(/\s+/g, " ");
  const cmWithYear = cleaned.match(/^(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i);
  if (cmWithYear) return `${cmWithYear[1].toUpperCase()}/${cmWithYear[2].slice(-2)}`;

  const cmWithoutYear = cleaned.match(/^(CM\/\d+\/\d+)$/i);
  if (cmWithoutYear) {
    const shortYr = year.trim().slice(-2);
    return shortYr.length === 2
      ? `${cmWithoutYear[1].toUpperCase()}/${shortYr}`
      : cmWithoutYear[1].toUpperCase();
  }

  const explicitYear = cleaned.match(/(\d+)\s*\/\s*(\d{2,4})$/);
  if (explicitYear) return `${explicitYear[1]}/${explicitYear[2].slice(-2)}`;

  const groups = cleaned.match(/\d+/g);
  const lastDigits = groups?.[groups.length - 1];
  const shortYear = year.trim().slice(-2);
  if (lastDigits && shortYear.length === 2) return `${lastDigits}/${shortYear}`;
  return cleaned;
}

function parseLhcLastHearingRows(html, searchToken) {
  const $ = cheerio.load(html);
  let currentJudge = "";
  const allRows = [];

  $("table").each((_, tableEl) => {
    const headingText = sanitizePlainText($(tableEl).find("th h3").first().text());
    if (headingText) {
      currentJudge = headingText;
      return;
    }

    const cells = $(tableEl).find("tr").first().find("td");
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
      hearingDate: rawDate ? `${rawDate} (Last Recorded Hearing)` : "Not recorded on portal",
      caseStatus: shortResult || "Recorded on LHC Portal (short order pending)",
      location: location || "Lahore",
    });
  });

  const exactRegex = new RegExp(`(?:^|\\s|\\/)${escapeRegExp(searchToken)}$`, "i");
  const exactMatches = allRows.filter((row) => exactRegex.test(row.caseTitle));
  if (exactMatches.length === 0) return [];

  exactMatches.sort((a, b) => (/\bCM\//i.test(a.caseTitle) ? 1 : 0) - (/\bCM\//i.test(b.caseTitle) ? 1 : 0));
  return exactMatches;
}

function parseLhcCauseListRows(html, searchToken, listLabel, benchLocation) {
  const $ = cheerio.load(html);
  let currentDate = "";
  let currentBench = "";
  const allRows = [];

  $("table").each((_, tableEl) => {
    const thEl = $(tableEl).find("th").first();
    if (thEl.length > 0 && $(tableEl).find("th").length === 1) {
      const thHtml = thEl.html() ?? "";
      const lines = thHtml
        .split(/<br\s*\/?>/gi)
        .map((seg) => sanitizePlainText(cheerio.load(seg).text()))
        .filter(Boolean);
      if (lines[0] && /^\d{2}-\d{2}-\d{4}$/.test(lines[0])) {
        currentDate = lines[0];
        currentBench = lines.slice(1).join(" — ");
        return;
      }
    }

    const cells = $(tableEl).find("tr").first().find("td");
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

  const exactRegex = new RegExp(`(?:^|\\s|\\/)${escapeRegExp(searchToken)}$`, "i");
  const exactMatches = allRows.filter((row) => exactRegex.test(row.caseNo));
  if (exactMatches.length === 0) return [];

  exactMatches.sort((a, b) => (/\bCM\//i.test(a.caseNo) ? 1 : 0) - (/\bCM\//i.test(b.caseNo) ? 1 : 0));
  return exactMatches;
}

function mergeLhcBenchResults(lastRows, causeRows) {
  if (lastRows.length === 0 && causeRows.length === 0) return null;

  const primaryLast = lastRows[0] ?? null;
  const primaryCause = causeRows[0] ?? null;
  const additionalMatches = [];
  const seen = new Set();

  if (primaryLast && primaryCause) {
    const statusParts = [primaryLast.caseStatus];
    if (primaryLast.rawDate) statusParts.push(`Last Hearing: ${primaryLast.rawDate}`);
    statusParts.push(
      primaryCause.remarks
        ? `${primaryCause.listLabel} Cause List (${primaryCause.remarks})`
        : `Fixed on ${primaryCause.listLabel} Cause List`
    );

    seen.add(primaryLast.caseTitle.toLowerCase());
    seen.add(primaryCause.caseNo.toLowerCase());

    for (const row of lastRows.slice(1)) {
      const k = row.caseTitle.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      additionalMatches.push({
        caseTitle: row.caseTitle,
        petitionerVsRespondent: row.petitionerVsRespondent,
        benchJudge: row.benchJudge,
        hearingDate: row.hearingDate,
        caseStatus: row.caseStatus,
        location: row.location,
      });
    }

    for (const row of causeRows.slice(1)) {
      const k = row.caseNo.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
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
      petitionerVsRespondent: primaryCause.petitionerVsRespondent || primaryLast.petitionerVsRespondent,
      nextHearingDate: primaryCause.hearingDate,
      benchJudge: primaryCause.benchJudge || primaryLast.benchJudge,
      caseStatus: statusParts.join(" • "),
      additionalMatches: additionalMatches.length > 0 ? additionalMatches.slice(0, 10) : undefined,
    };
  }

  if (primaryCause) {
    const baseStatus = primaryCause.remarks
      ? `Fixed on LHC ${primaryCause.listLabel} Cause List (${primaryCause.remarks})`
      : `Fixed on LHC ${primaryCause.listLabel} Cause List`;

    for (const row of causeRows.slice(1, 10)) {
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
        ? `${baseStatus} • Counsel: ${primaryCause.lawyers}`
        : baseStatus,
      additionalMatches: additionalMatches.length > 0 ? additionalMatches : undefined,
    };
  }

  for (const row of lastRows.slice(1, 10)) {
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
    caseTitle: primaryLast.caseTitle,
    petitionerVsRespondent: primaryLast.petitionerVsRespondent,
    nextHearingDate: primaryLast.hearingDate,
    benchJudge: primaryLast.benchJudge,
    caseStatus: primaryLast.caseStatus,
    additionalMatches: additionalMatches.length > 0 ? additionalMatches : undefined,
  };
}

async function queryLhcBench(bench, searchToken) {
  const statusUrl = `${LHC_STATUS_ENDPOINT}?courtName=All+Courts&bench=${bench}&caseNumber=${encodeURIComponent(searchToken)}&hearingDate=&partyName=`;
  const urgentUrl = `${LHC_URGENT_ENDPOINT}?courtName=All+Courts&bench=${bench}&location=0&caseNumber=${encodeURIComponent(searchToken)}&lawyerCode=&lawyerName=&partyName=&lawyer_cnic=&lawyer_mobile=`;
  const regularUrl = `${LHC_REGULAR_ENDPOINT}?weekDay=0&courtName=All+Courts&color=0&location=0&bench=${bench}&caseNumber=${encodeURIComponent(searchToken)}&lawyerCode=&lawyerName=&partyName=&lawyer_cnic=&lawyer_mobile=`;

  const [st, ur, rg] = await Promise.all([
    fetchHtml(statusUrl),
    fetchHtml(urgentUrl),
    fetchHtml(regularUrl),
  ]);

  if (!st.ok && !ur.ok && !rg.ok) {
    return { parsed: null, errorReason: st.reason };
  }

  const loc = LHC_BENCH_LABELS[bench];
  const lastRows = st.ok ? parseLhcLastHearingRows(st.html, searchToken) : [];
  const urgentRows = ur.ok ? parseLhcCauseListRows(ur.html, searchToken, "Urgent", loc) : [];
  const regularRows = rg.ok ? parseLhcCauseListRows(rg.html, searchToken, "Regular", loc) : [];

  return {
    parsed: mergeLhcBenchResults(lastRows, [...urgentRows, ...regularRows]),
    errorReason: null,
  };
}

async function lookupLhc(caseNumber, caseYear, specificBench = null) {
  const token = buildLhcSearchToken(caseNumber, caseYear);

  if (specificBench) {
    const res = await queryLhcBench(specificBench, token);
    if (res.parsed) {
      return { found: true, data: res.parsed, officialPortalUrl: PORTAL_URLS.LHC };
    }
    return {
      found: false,
      reason: res.errorReason || "case_not_found_in_html",
      officialPortalUrl: PORTAL_URLS.LHC,
    };
  }

  const lahore = await queryLhcBench("L", token);
  if (lahore.parsed) {
    return { found: true, data: lahore.parsed, officialPortalUrl: PORTAL_URLS.LHC };
  }
  if (lahore.errorReason) {
    return { found: false, reason: lahore.errorReason, officialPortalUrl: PORTAL_URLS.LHC };
  }

  const regional = await Promise.all(
    ["R", "M", "B"].map(async (b) => ({ bench: b, res: await queryLhcBench(b, token) }))
  );
  const hit = regional.find((r) => r.res.parsed !== null);
  if (hit?.res.parsed) {
    const resolvedCourtCode =
      hit.bench === "R"
        ? "LHC_RAWALPINDI"
        : hit.bench === "M"
          ? "LHC_MULTAN"
          : hit.bench === "B"
            ? "LHC_BAHAWALPUR"
            : "LHC";
    return {
      found: true,
      data: { ...hit.res.parsed, resolvedCourtCode },
      officialPortalUrl: PORTAL_URLS.LHC,
    };
  }
  return { found: false, reason: "case_not_found_in_html", officialPortalUrl: PORTAL_URLS.LHC };
}

// ----------------------------------------------------------------------------
// SCP PARSER (Active Public Cause List)
// ----------------------------------------------------------------------------
let scpCache = null;

function compactCaseId(val) {
  return String(val || "").replace(/[\s.]+/g, "").toUpperCase();
}

async function lookupScp(caseNumber, caseYear) {
  let entries = null;
  if (scpCache && Date.now() - scpCache.fetchedAt < SCP_CACHE_TTL_MS) {
    entries = scpCache.entries;
  } else {
    const res = await fetchHtml(SCP_CAUSE_LIST_ENDPOINT, {
      allowRecaptchaScriptOnPublicGet: true,
    });
    if (!res.ok) {
      return { found: false, reason: res.reason, officialPortalUrl: PORTAL_URLS.SCP };
    }

    const $ = cheerio.load(res.html);
    const rawJson = $("#MainContent_hfJsonData").attr("value");
    if (!rawJson) {
      return { found: false, reason: "invalid_html", officialPortalUrl: PORTAL_URLS.SCP };
    }

    try {
      const parsed = JSON.parse(rawJson);
      entries = [];
      for (const group of parsed.Groups || []) {
        const benchHeader = sanitizePlainText((group.Header || "").replace(/\r?\n+/g, " — "));
        for (const sg of group.SubGroups || []) {
          const subLines = (sg.SubHeader || "").split(/\r?\n/).map(sanitizePlainText).filter(Boolean);
          const hearingDate = subLines[0] || "";
          const causeListCode = subLines[1] || "";
          for (const item of sg.Cases || []) {
            const caseNo = sanitizePlainText((item.CaseNo || "").replace(/\r?\n+/g, " "));
            if (!caseNo) continue;
            const m = caseNo.match(/(\d+)(?:-([A-Z]))?\s*\/\s*(\d{4})$/i);
            entries.push({
              caseNo,
              compactCaseNo: compactCaseId(caseNo),
              numericPart: m?.[1] || "",
              branchSuffix: (m?.[2] || "").toUpperCase(),
              yearPart: m?.[3] || "",
              parties: sanitizePlainText((item.PartiesName || "").replace(/\r?\n+/g, " ")),
              benchHeader: benchHeader || "Supreme Court of Pakistan Bench",
              hearingDate,
              causeListCode,
              fixTime: sanitizePlainText(item.FixTime || ""),
              srNo: sanitizePlainText(item.SNoDisp || ""),
            });
          }
        }
      }
      scpCache = { fetchedAt: Date.now(), entries };
    } catch {
      return { found: false, reason: "invalid_html", officialPortalUrl: PORTAL_URLS.SCP };
    }
  }

  const cleaned = caseNumber.trim();
  const compactQuery = compactCaseId(cleaned.includes("/") ? cleaned : `${cleaned}/${caseYear}`);
  const m = cleaned.match(/(\d+)(?:-([A-Z]))?(?:\s*\/\s*\d{2,4})?$/i);
  const queryNum = m?.[1] || "";
  const queryBranch = (m?.[2] || "").toUpperCase();

  let matches = entries.filter((e) => e.compactCaseNo === compactQuery);
  if (matches.length === 0 && queryNum) {
    matches = entries.filter((e) => {
      if (e.numericPart !== queryNum) return false;
      if (caseYear && e.yearPart && e.yearPart !== caseYear) return false;
      if (queryBranch && e.branchSuffix !== queryBranch) return false;
      return true;
    });
  }

  if (matches.length === 0) {
    return { found: false, reason: "case_not_found_in_html", officialPortalUrl: PORTAL_URLS.SCP };
  }

  const formatHearing = (e) =>
    [e.hearingDate, e.fixTime ? `at ${e.fixTime}` : "", e.causeListCode ? `(${e.causeListCode})` : ""]
      .filter(Boolean)
      .join(" ") || "Fixed on Supreme Court Cause List";
  const formatStatus = (e) =>
    `Fixed on Supreme Court Cause List (${e.srNo ? `Sr. #${e.srNo}` : "Fixed"})`;

  const primary = matches[0];
  const additionalMatches = matches.slice(1, 10).map((item) => ({
    caseTitle: item.caseNo,
    petitionerVsRespondent: item.parties || "Not listed on portal",
    benchJudge: item.benchHeader,
    hearingDate: formatHearing(item),
    caseStatus: formatStatus(item),
    location: "Supreme Court of Pakistan",
  }));

  return {
    found: true,
    officialPortalUrl: PORTAL_URLS.SCP,
    data: {
      caseTitle: primary.caseNo,
      petitionerVsRespondent: primary.parties || "Not listed on portal",
      nextHearingDate: formatHearing(primary),
      benchJudge: primary.benchHeader,
      caseStatus: formatStatus(primary),
      additionalMatches: additionalMatches.length > 0 ? additionalMatches : undefined,
    },
  };
}

async function runCourtLookup(courtCode, caseNumber, caseYear) {
  if (courtCode === "LHC") return lookupLhc(caseNumber, caseYear, null);
  if (courtCode === "LHC_MULTAN") return lookupLhc(caseNumber, caseYear, "M");
  if (courtCode === "LHC_RAWALPINDI") return lookupLhc(caseNumber, caseYear, "R");
  if (courtCode === "LHC_BAHAWALPUR") return lookupLhc(caseNumber, caseYear, "B");
  if (courtCode === "SCP") return lookupScp(caseNumber, caseYear);
  return {
    found: false,
    reason: "endpoint_unconfigured",
    officialPortalUrl: PORTAL_URLS[courtCode] ?? null,
  };
}

// ----------------------------------------------------------------------------
// WORKER RUNTIME
// ----------------------------------------------------------------------------
async function createAuthenticatedClient() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, ".env.local"));
  loadEnvFile(path.join(rootDir, ".env"));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (isPlaceholder(url)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured in .env.local.");
  }

  if (!isPlaceholder(serviceKey)) {
    log("[AUTH] Connected using SUPABASE_SERVICE_ROLE_KEY.");
    return {
      supabase: createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      adminUserId: null,
    };
  }

  if (isPlaceholder(anonKey)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured in .env.local.");
  }

  const email = process.env.COURT_SYNC_ADMIN_EMAIL?.trim();
  const password = process.env.COURT_SYNC_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Set either SUPABASE_SERVICE_ROLE_KEY or COURT_SYNC_ADMIN_EMAIL + COURT_SYNC_ADMIN_PASSWORD in .env.local."
    );
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: true },
  });

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new Error(`Admin sign-in failed for ${email}: ${error?.message || "Invalid credentials"}`);
  }

  log(`[AUTH] Authenticated as authorized admin (${email}).`);
  return { supabase, adminUserId: data.user.id };
}

async function main() {
  console.log("============================================================================");
  console.log("  REHMAT LAW ASSOCIATES — PAKISTAN CHAMBERS COURT SYNC WORKER");
  console.log("============================================================================");

  const { supabase, adminUserId } = await createAuthenticatedClient();
  const workerId = `pk-chambers-${os.hostname().toLowerCase().replace(/[^a-z0-9-]/g, "")}`;

  async function ensureSession() {
    const email = process.env.COURT_SYNC_ADMIN_EMAIL?.trim();
    const password = process.env.COURT_SYNC_ADMIN_PASSWORD;
    if (!email || !password || !isPlaceholder(process.env.SUPABASE_SERVICE_ROLE_KEY)) {
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      await supabase.auth.signInWithPassword({ email, password });
    }
  }

  async function sendHeartbeat() {
    await ensureSession();
    const { error } = await supabase.from("court_sync_workers").upsert(
      {
        worker_id: workerId,
        label: `Lahore Chambers Worker (${os.hostname()})`,
        last_seen_at: new Date().toISOString(),
        metadata: { platform: process.platform, node: process.version },
      },
      { onConflict: "worker_id" }
    );
    if (error) {
      log(`[WARN] Heartbeat update failed: ${error.message}`);
    }
  }

  await sendHeartbeat();
  log(`[READY] Worker "${workerId}" is online and listening for live court sync jobs...`);

  setInterval(() => {
    void sendHeartbeat();
  }, HEARTBEAT_INTERVAL_MS);

  let busy = false;

  async function pollOnce() {
    if (busy) return;
    busy = true;
    try {
      const { data: jobs, error } = await supabase
        .from("court_sync_jobs")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(3);

      if (error || !jobs || jobs.length === 0) {
        return;
      }

      for (const job of jobs) {
        // Claim job atomically (only if still pending)
        const { data: claimed } = await supabase
          .from("court_sync_jobs")
          .update({ status: "processing" })
          .eq("id", job.id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();

        if (!claimed) continue;

        const t0 = Date.now();
        log(`[JOB] Fetching ${job.court_code} ${job.case_number}/${job.case_year} ...`);

        const result = await runCourtLookup(job.court_code, job.case_number, job.case_year);
        const elapsed = Date.now() - t0;

        if (result.found && result.data) {
          const nowIso = new Date().toISOString();

          if (job.auto_save) {
            const targetCourtCode = result.data.resolvedCourtCode || job.court_code;
            await supabase.from("tracked_cases").upsert(
              {
                court_code: targetCourtCode,
                court_name: COURT_NAMES[targetCourtCode] || targetCourtCode,
                case_number: job.case_number,
                case_year: job.case_year,
                case_title: result.data.caseTitle ?? null,
                petitioner_vs_respondent: result.data.petitionerVsRespondent ?? null,
                next_hearing_date: result.data.nextHearingDate ?? null,
                bench_judge: result.data.benchJudge ?? null,
                case_status: result.data.caseStatus ?? null,
                source_type: "court_portal",
                source_portal_url: result.officialPortalUrl ?? null,
                last_synced_at: nowIso,
                updated_by: job.requested_by || adminUserId,
              },
              { onConflict: "court_code,case_number,case_year" }
            );
          }

          await supabase
            .from("court_sync_jobs")
            .update({
              status: "completed",
              result_payload: {
                data: result.data,
                officialPortalUrl: result.officialPortalUrl,
              },
              completed_at: nowIso,
            })
            .eq("id", job.id);

          log(
            `[DONE] ${job.court_code} ${job.case_number}/${job.case_year} -> FOUND (${result.data.caseTitle || "matched"}) in ${elapsed}ms`
          );
        } else {
          await supabase
            .from("court_sync_jobs")
            .update({
              status: "not_found",
              result_payload: {
                reason: result.reason || "case_not_found_in_html",
                officialPortalUrl: result.officialPortalUrl,
              },
              completed_at: new Date().toISOString(),
            })
            .eq("id", job.id);

          log(
            `[DONE] ${job.court_code} ${job.case_number}/${job.case_year} -> NOT FOUND (${result.reason}) in ${elapsed}ms`
          );
        }
      }
    } catch (err) {
      log(`[ERROR] Poll loop error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      busy = false;
    }
  }

  setInterval(() => {
    void pollOnce();
  }, POLL_INTERVAL_MS);
}

main().catch((err) => {
  console.error("[FATAL]", err instanceof Error ? err.message : err);
  process.exit(1);
});
