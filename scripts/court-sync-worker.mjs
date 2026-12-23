#!/usr/bin/env node
/**
 * REHMAT LAW ASSOCIATES — PAKISTAN CHAMBERS COURT SYNC WORKER (HOSTINGER PHP EDITION)
 * -----------------------------------------------------------------------------------
 * Runs on a Pakistan office PC (or Pakistan VPS) and bridges live court lookups for
 * the Hostinger-hosted website when data.lhc.gov.pk restricts overseas datacenter IPs.
 *
 * Strictly queries ONLY verified zero-CAPTCHA public endpoints:
 *   - LHC Urgent, Supplementary, Regular Cause Lists, Diary Objections & Last Hearing
 *   - SCP Active Cause List (scp.gov.pk/CauseListSearch)
 *
 * Configuration (.env.worker in project root, or environment variables):
 *   RLA_SITE_URL=https://yourdomain.com
 *   RLA_SYNC_WORKER_KEY=<your COURT_SYNC_WORKER_KEY from Hostinger api/config.local.php>
 *   (or RLA_JWT_SECRET=<your JWT_SECRET from Hostinger api/config.php>)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const REQUEST_TIMEOUT_MS = 6_000;
const LOOKUP_BUDGET_MS = 12_000;
const POLL_INTERVAL_MS = 2_000;
const HEARTBEAT_INTERVAL_MS = 25_000;
const API_TIMEOUT_MS = 15_000;

const LHC_PORTAL_URLS = {
  last_hearing: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  urgent: "https://data.lhc.gov.pk/case_management/urgent_cause_list",
  supplementary: "https://data.lhc.gov.pk/case_management/supplementary_cause_list",
  regular: "https://data.lhc.gov.pk/case_management/regular_cause_list",
  diary_objection: "https://data.lhc.gov.pk/case_management/diary_objection_cases",
};

const LHC_SEATS = {
  LHC: { bench: "L", location: "All", label: "Lahore", fallbackBenches: ["R", "M", "B"] },
  LHC_RAWALPINDI: { bench: "R", location: "RWPAbid", label: "Rawalpindi", fallbackBenches: [] },
  LHC_MULTAN: { bench: "M", location: "Mulriaz", label: "Multan", fallbackBenches: [] },
  LHC_BAHAWALPUR: { bench: "B", location: "bwpsaeed", label: "Bahawalpur", fallbackBenches: [] },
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

loadEnvFile(path.join(ROOT_DIR, ".env.worker"));
loadEnvFile(path.join(ROOT_DIR, ".env.local"));

const SITE_URL = (process.env.RLA_SITE_URL || "").trim().replace(/\/+$/, "");
const DIRECT_KEY = (process.env.RLA_SYNC_WORKER_KEY || "").trim();
const JWT_SECRET = (process.env.RLA_JWT_SECRET || "").trim();
const WORKER_KEY =
  DIRECT_KEY ||
  (JWT_SECRET
    ? crypto.createHmac("sha256", JWT_SECRET).update("rla-court-sync-worker-v1").digest("hex")
    : "");
const ADMIN_EMAIL = (
  process.env.RLA_ADMIN_EMAIL ||
  process.env.COURT_SYNC_ADMIN_EMAIL ||
  ""
).trim();
const ADMIN_PASSWORD = (
  process.env.RLA_ADMIN_PASSWORD ||
  process.env.COURT_SYNC_ADMIN_PASSWORD ||
  ""
).trim();
let cachedAdminToken = "";

const WORKER_ID =
  (process.env.RLA_WORKER_ID || "").trim() ||
  `pk-chambers-${os.hostname().toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
const WORKER_LABEL =
  (process.env.RLA_WORKER_LABEL || "").trim() ||
  `Lahore Chambers PC (${os.hostname()})`;

const LOG_FILE_PATH = path.join(os.tmpdir(), "rla-court-sync-worker.log");

function logInfo(msg) {
  const line = `${new Date().toISOString()} ${msg}`;
  console.log(line);
  try {
    if (fs.existsSync(LOG_FILE_PATH) && fs.statSync(LOG_FILE_PATH).size > 200_000) {
      fs.writeFileSync(LOG_FILE_PATH, "", "utf8");
    }
    fs.appendFileSync(LOG_FILE_PATH, line + "\n", "utf8");
  } catch {
    // Ignore log write errors
  }
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCharCode(parseInt(h, 16)));
}

function cleanHtmlText(html, brReplacement = " ") {
  const withBr = String(html || "").replace(/<br\s*\/?>/gi, brReplacement);
  const noTags = withBr.replace(/<[^>]*>/g, "");
  return decodeHtmlEntities(noTags).replace(/\s+/g, " ").trim();
}

function extractElements(html, tagName) {
  const re = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "gi");
  const out = [];
  let match;
  while ((match = re.exec(html)) !== null) {
    out.push(match[1]);
  }
  return out;
}

function buildLhcSearchToken(caseNumber, caseYear) {
  const cleaned = String(caseNumber || "").replace(/\s+/g, " ").trim().replace(/^\[+|\]+$/g, "");
  const shortYear = String(caseYear || "").trim().length >= 2 ? String(caseYear).trim().slice(-2) : "";

  let m = cleaned.match(/(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i);
  if (m) return `${m[1].toUpperCase()}/${m[2].slice(-2)}`;

  m = cleaned.match(/(CM\/\d+\/\d+)$/i);
  if (m) return shortYear ? `${m[1].toUpperCase()}/${shortYear}` : m[1].toUpperCase();

  m = cleaned.match(/(\d+-[A-Z])-(\d{2,4})$/i);
  if (m) return `${m[1].toUpperCase()}-${m[2].slice(-2)}`;

  m = cleaned.match(/(\d+)\s*\/\s*(\d{2,4})$/);
  if (m) return `${m[1]}/${m[2].slice(-2)}`;

  const digits = cleaned.match(/\d+/g);
  if (digits && digits.length > 0) {
    const last = digits[digits.length - 1];
    return shortYear ? `${last}/${shortYear}` : last;
  }
  return cleaned;
}

function normalizeShortYearToken(token) {
  const t = String(token || "").replace(/^[\[\s]+|[\]\s]+$/g, "").toUpperCase();
  let m = t.match(/^(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i);
  if (m) return `${m[1].toUpperCase()}/${m[2].slice(-2)}`;
  m = t.match(/^(\d+-[A-Z])-(\d{2,4})$/i);
  if (m) return `${m[1].toUpperCase()}-${m[2].slice(-2)}`;
  m = t.match(/^(\d+)\s*\/\s*(\d{2,4})$/);
  if (m) return `${m[1]}/${m[2].slice(-2)}`;
  return t;
}

function extractLhcCaseIdentifier(candidate) {
  const clean = String(candidate || "").replace(/[\[\]]/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  let m = clean.match(/(?:^|[\s(\[])(CM\/\d+\/\d+(?:-[A-Z])?(?:[\/\-]\d{2,4})?)(?:$|[\s)\]])/i);
  if (m) return normalizeShortYearToken(m[1]);
  m = clean.match(/(?:^|[\s(\[])(\d+-[A-Z]-\d{2,4})(?:$|[\s)\]])/i);
  if (m) return normalizeShortYearToken(m[1]);
  m = clean.match(/(?:^|[\s(\[])(\d+\/\d{2,4})(?:$|[\s)\]])/);
  if (m) return normalizeShortYearToken(m[1]);
  m = clean.match(/(?:^|[\s(\[])(\d+)(?:$|[\s)\]])/);
  if (m) return m[1];
  return clean.toUpperCase();
}

function matchesCaseToken(candidate, searchToken) {
  const normToken = normalizeShortYearToken(searchToken);
  if (!normToken) return true;

  const extracted = extractLhcCaseIdentifier(candidate);
  if (!extracted) return false;
  if (extracted === normToken) return true;

  const tokenHasYear = /(?:\/\d{2,4}|-[A-Z]-\d{2,4})$/i.test(normToken);
  if (!tokenHasYear) {
    const escaped = normToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (normToken.startsWith("CM/")) {
      return new RegExp(`^${escaped}\\/\\d{2,4}$`, "i").test(extracted);
    }
    return new RegExp(`^${escaped}(?:\\/\\d{2,4}|-[A-Z]-\\d{2,4})$`, "i").test(extracted);
  }

  return false;
}

function locationToCourtCode(location) {
  const lower = String(location || "").toLowerCase();
  if (lower.includes("rawalpindi") || lower.includes("rwp")) return "LHC_RAWALPINDI";
  if (lower.includes("multan")) return "LHC_MULTAN";
  if (lower.includes("bahawalpur") || lower.includes("bwp")) return "LHC_BAHAWALPUR";
  return "LHC";
}

function parseLastHearingRows(html, searchToken, isPartySearch) {
  if (/No Record Found/i.test(html) || !/<table/i.test(html)) return [];
  const tables = extractElements(html, "table");
  let currentJudge = "";
  const allRows = [];

  for (const tbl of tables) {
    const h3s = extractElements(tbl, "h3");
    const tdsCheck = extractElements(tbl, "td");
    if (h3s.length > 0 && tdsCheck.length === 0) {
      const jt = cleanHtmlText(h3s[0], " — ");
      if (jt) currentJudge = jt;
      continue;
    }
    const trs = extractElements(tbl, "tr");
    if (trs.length === 0) continue;
    const tds = extractElements(trs[0], "td");
    if (tds.length < 5) continue;

    const caseTitle = cleanHtmlText(tds[0], " ");
    const location = cleanHtmlText(tds[1], " ");
    const parties = cleanHtmlText(tds[2], " ");
    const rawDate = cleanHtmlText(tds[3], " ");
    const shortResult = cleanHtmlText(tds[4], " ");
    if (!caseTitle || /^Case #/i.test(caseTitle)) continue;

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
      portalUrl: LHC_PORTAL_URLS.last_hearing,
    });
  }

  let rows = allRows;
  if (!isPartySearch) {
    rows = rows.filter((r) => matchesCaseToken(r.caseTitle, searchToken));
  }
  const queryIsCm = /^CM\//i.test(searchToken.trim());
  rows.sort((a, b) => {
    const aCm = /\bCM\//i.test(a.caseTitle) ? 1 : 0;
    const bCm = /\bCM\//i.test(b.caseTitle) ? 1 : 0;
    return queryIsCm ? bCm - aCm : aCm - bCm;
  });
  return rows.slice(0, 20);
}

function parseCauseListRows(html, searchToken, listLabel, defaultLocation, portalUrl, isPartySearch) {
  if (/No Record Found/i.test(html) || !/<table/i.test(html)) return [];
  const tables = extractElements(html, "table");
  let currentDate = "";
  let currentBench = "";
  let currentLocation = defaultLocation;
  const allRows = [];

  for (const tbl of tables) {
    const ths = extractElements(tbl, "th");
    if (ths.length === 1) {
      const lines = ths[0]
        .split(/<br\s*\/?>/i)
        .map((s) => cleanHtmlText(s, " "))
        .filter(Boolean);
      if (lines[0] && /^\d{2}-\d{2}-\d{4}$/.test(lines[0])) {
        currentDate = lines[0];
        currentBench = lines.slice(1).join(" — ");
        const locM = currentBench.match(/\[(Rawalpindi|Multan|Bahawalpur|Lahore)\]/i);
        if (locM) currentLocation = locM[1][0].toUpperCase() + locM[1].slice(1).toLowerCase();
        continue;
      }
    }
    const trs = extractElements(tbl, "tr");
    if (trs.length === 0) continue;
    const tds = extractElements(trs[0], "td");
    if (tds.length < 6) continue;

    const category = cleanHtmlText(tds[1], " ");
    const caseNo = cleanHtmlText(tds[2], " ").replace(/^[\[\s]+|[\]\s]+$/g, "");
    const parties = cleanHtmlText(tds[3], " ");
    const lawyers = cleanHtmlText(tds[4], " ");
    const issueDate = tds.length >= 7 ? cleanHtmlText(tds[5], " ") : "";
    const remarks = tds.length >= 7 ? cleanHtmlText(tds[6], " ") : cleanHtmlText(tds[5], " ");

    if (!caseNo || !/\d/.test(caseNo)) continue;
    if (/Legend/i.test(category) || /Old Cause List/i.test(caseNo)) continue;

    const shortCat = category
      .split(" - ")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(" — ");
    const caseTitle = shortCat ? `${shortCat} (${caseNo})` : caseNo;
    const hearingDate = currentDate
      ? `${currentDate} (${listLabel} Cause List)`
      : issueDate
        ? `${issueDate} (${listLabel} Cause List)`
        : `Fixed on ${listLabel} Cause List`;

    allRows.push({
      caseTitle,
      caseNo,
      petitionerVsRespondent: parties || "Not listed on portal",
      benchJudge: currentBench
        ? `${currentBench} (${currentLocation})`
        : `Lahore High Court Bench (${currentLocation})`,
      rawDate: currentDate || issueDate,
      hearingDate,
      listLabel,
      lawyers,
      remarks,
      location: currentLocation,
      portalUrl,
    });
  }

  let rows = allRows;
  if (!isPartySearch) {
    rows = rows.filter((r) => matchesCaseToken(r.caseNo, searchToken));
  }
  const queryIsCm = /^CM\//i.test(searchToken.trim());
  rows.sort((a, b) => {
    const aCm = /\bCM\//i.test(a.caseNo) ? 1 : 0;
    const bCm = /\bCM\//i.test(b.caseNo) ? 1 : 0;
    return queryIsCm ? bCm - aCm : aCm - bCm;
  });
  return rows.slice(0, 20);
}

function parseDiaryObjectionRows(html, diaryNeedle, benchLocation, isPartySearch) {
  if (/Total Cases <b>\(0\)<\/b>/i.test(html) || !/<table/i.test(html)) return [];
  const rows = [];
  const trs = extractElements(html, "tr");
  for (const tr of trs) {
    const tds = extractElements(tr, "td");
    if (tds.length < 7) continue;
    const diaryNo = cleanHtmlText(tds[1], " ");
    const diaryDate = cleanHtmlText(tds[2], " ");
    const parties = cleanHtmlText(tds[3], " ");
    const lawyer = cleanHtmlText(tds[4], " ");
    const caseType = cleanHtmlText(tds[5], " ");
    const objection = cleanHtmlText(tds[6], " ");
    if (!diaryNo || !/\d/.test(diaryNo)) continue;
    const cleanDiaryNo = diaryNo.trim().replace(/^#+\s*/, "").toUpperCase();
    const cleanNeedle = String(diaryNeedle || "").trim().replace(/^#+\s*/, "").toUpperCase();
    if (!isPartySearch && cleanNeedle && cleanDiaryNo !== cleanNeedle) {
      continue;
    }
    rows.push({
      caseTitle: `${caseType || "Case"} — Diary #${diaryNo}`,
      caseNo: diaryNo,
      petitionerVsRespondent: parties || "Not listed on portal",
      benchJudge: `LHC Diary / Scrutiny Branch (${benchLocation})`,
      rawDate: diaryDate,
      hearingDate: diaryDate ? `${diaryDate} (Diary Objection Date)` : "Diary Objection Listed",
      listLabel: "Diary Objection",
      lawyers: lawyer,
      remarks: objection ? `Objection: ${objection}` : "Listed under Diary Objections",
      location: benchLocation,
      portalUrl: LHC_PORTAL_URLS.diary_objection,
    });
  }
  return rows.slice(0, 20);
}

function mergeLhcResults(lastHearingRows, causeListRows, objectionRows, fallbackCourtCode, isPartySearch) {
  const activeListRows = [...causeListRows, ...objectionRows];
  const primaryActive = activeListRows[0] || null;
  const primaryLast = lastHearingRows[0] || null;
  if (!primaryActive && !primaryLast) return null;

  const additionalMatches = [];
  const sameCase =
    primaryActive &&
    primaryLast &&
    (!isPartySearch || matchesCaseToken(primaryLast.caseTitle, primaryActive.caseNo));

  if (sameCase) {
    const statusParts = [primaryLast.caseStatus];
    if (primaryLast.rawDate) statusParts.push(`Last Hearing: ${primaryLast.rawDate}`);
    statusParts.push(
      primaryActive.listLabel === "Diary Objection"
        ? primaryActive.remarks
        : primaryActive.remarks
          ? `Fixed on ${primaryActive.listLabel} Cause List (${primaryActive.remarks})`
          : `Fixed on ${primaryActive.listLabel} Cause List`
    );
    if (primaryActive.lawyers) statusParts.push(`Counsel: ${primaryActive.lawyers}`);

    const seen = new Set([primaryLast.caseTitle.toLowerCase()]);
    for (const row of activeListRows.slice(1)) {
      const k = `${row.listLabel}|${row.caseNo}|${row.rawDate}`.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      additionalMatches.push({
        caseTitle: row.caseTitle,
        petitionerVsRespondent: row.petitionerVsRespondent,
        benchJudge: row.benchJudge,
        hearingDate: row.hearingDate,
        caseStatus:
          row.listLabel === "Diary Objection"
            ? row.remarks
            : row.remarks
              ? `${row.listLabel} Cause List (${row.remarks})`
              : `Fixed on ${row.listLabel} Cause List`,
        location: row.location,
      });
    }
    for (const row of lastHearingRows.slice(1)) {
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

    return {
      caseTitle: primaryLast.caseTitle.slice(0, 300),
      petitionerVsRespondent: (primaryActive.petitionerVsRespondent || primaryLast.petitionerVsRespondent).slice(0, 320),
      nextHearingDate: primaryActive.hearingDate.slice(0, 120),
      benchJudge: (primaryActive.benchJudge || primaryLast.benchJudge).slice(0, 240),
      caseStatus: statusParts.join(" • ").slice(0, 300),
      resolvedCourtCode: locationToCourtCode(primaryActive.location || primaryLast.location) || fallbackCourtCode,
      officialPortalUrl: primaryActive.portalUrl,
      additionalMatches: additionalMatches.length > 0 ? additionalMatches.slice(0, 12) : null,
    };
  }

  if (primaryActive) {
    let status =
      primaryActive.listLabel === "Diary Objection"
        ? primaryActive.remarks
        : primaryActive.remarks
          ? `Fixed on LHC ${primaryActive.listLabel} Cause List (${primaryActive.remarks})`
          : `Fixed on LHC ${primaryActive.listLabel} Cause List`;
    if (primaryActive.lawyers && !status.includes("Counsel:")) {
      status += ` • Counsel: ${primaryActive.lawyers}`;
    }
    for (const row of activeListRows.slice(1, 11)) {
      additionalMatches.push({
        caseTitle: row.caseTitle,
        petitionerVsRespondent: row.petitionerVsRespondent,
        benchJudge: row.benchJudge,
        hearingDate: row.hearingDate,
        caseStatus:
          row.listLabel === "Diary Objection"
            ? row.remarks
            : row.remarks
              ? `${row.listLabel} Cause List (${row.remarks})`
              : `Fixed on ${row.listLabel} Cause List`,
        location: row.location,
      });
    }
    for (const row of lastHearingRows) {
      if (additionalMatches.length >= 12) break;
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
      caseTitle: primaryActive.caseTitle.slice(0, 300),
      petitionerVsRespondent: primaryActive.petitionerVsRespondent.slice(0, 320),
      nextHearingDate: primaryActive.hearingDate.slice(0, 120),
      benchJudge: primaryActive.benchJudge.slice(0, 240),
      caseStatus: status.slice(0, 300),
      resolvedCourtCode: locationToCourtCode(primaryActive.location) || fallbackCourtCode,
      officialPortalUrl: primaryActive.portalUrl,
      additionalMatches: additionalMatches.length > 0 ? additionalMatches : null,
    };
  }

  for (const row of lastHearingRows.slice(1, 13)) {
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
    caseTitle: primaryLast.caseTitle.slice(0, 300),
    petitionerVsRespondent: primaryLast.petitionerVsRespondent.slice(0, 320),
    nextHearingDate: primaryLast.hearingDate.slice(0, 120),
    benchJudge: primaryLast.benchJudge.slice(0, 240),
    caseStatus: primaryLast.caseStatus.slice(0, 300),
    resolvedCourtCode: locationToCourtCode(primaryLast.location) || fallbackCourtCode,
    officialPortalUrl: primaryLast.portalUrl,
    additionalMatches: additionalMatches.length > 0 ? additionalMatches : null,
  };
}

async function fetchText(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const safeTimeout = Math.max(2_000, Math.min(timeoutMs, 10_000));
  const timer = setTimeout(() => controller.abort(), safeTimeout);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        Connection: "keep-alive",
        Referer: "https://data.lhc.gov.pk/case_management/last_hearing_status",
      },
    });
    if (!res.ok) return { ok: false, body: "", status: res.status, networkError: false };
    return { ok: true, body: await res.text(), status: res.status, networkError: false };
  } catch (err) {
    return {
      ok: false,
      body: "",
      status: 0,
      networkError: true,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runLhcLookup(courtCode, caseNumber, caseYear) {
  const seat = LHC_SEATS[courtCode];
  const hasDigits = /\d/.test(caseNumber);
  const isPartySearch = !hasDigits;
  const searchToken = isPartySearch ? caseNumber.trim() : buildLhcSearchToken(caseNumber, caseYear);
  if (!searchToken) return null;

  let diaryDigits = "";
  if (!isPartySearch) {
    const dm = caseNumber.trim().match(/(?:^|[\/\-])(\d{2,7})(?:[\/\-]\d{2,4})?$/) || caseNumber.match(/\d+/);
    diaryDigits = dm ? dm[1] || dm[0] : "";
  }

  const caseParam = isPartySearch ? "" : searchToken;
  const partyParam = isPartySearch ? searchToken : "";
  const deadline = Date.now() + LOOKUP_BUDGET_MS;

  // Order fastest cause lists first over Node's HTTP/1.1 Keep-Alive connection
  // so we never burst 5-11 parallel sockets (which triggers LHC IPS drops).
  const orderedEndpoints = [
    [
      "urgent",
      5_000,
      "https://data.lhc.gov.pk/dynamic/cause_list_urgent2_result.php?" +
        new URLSearchParams({
          courtName: "All Courts",
          bench: "",
          location: seat.location,
          caseNumber: caseParam,
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
          lawyer_cnic: "",
          lawyer_mobile: "",
        }),
    ],
    [
      "supplementary",
      5_000,
      "https://data.lhc.gov.pk/dynamic/cause_list_supply_result.php?" +
        new URLSearchParams({
          format1: "court",
          issueDate: "",
          hearingDate: "",
          courtName: "All Courts",
          bench: "",
          color: "0",
          location: seat.location,
          caseNumber: caseParam,
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
          lawyer_cnic: "",
          lawyer_mobile: "",
        }),
    ],
    [
      "regular",
      5_000,
      "https://data.lhc.gov.pk/dynamic/cause_list_regular_result.php?" +
        new URLSearchParams({
          weekDay: "0",
          courtName: "All Courts",
          color: "0",
          location: seat.location,
          bench: "",
          caseNumber: caseParam,
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
          lawyer_cnic: "",
          lawyer_mobile: "",
        }),
    ],
    [
      "diary_objection",
      5_000,
      "https://data.lhc.gov.pk/dynamic/diary_objection_result.php?" +
        new URLSearchParams({
          bench: seat.bench,
          diaryNumber: isPartySearch ? "" : diaryDigits,
          diaryDate: "",
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
        }),
    ],
    [
      "last_hearing",
      8_000,
      "https://data.lhc.gov.pk/dynamic/case_status_result.php?" +
        new URLSearchParams({
          courtName: "All Courts",
          bench: seat.bench,
          caseNumber: caseParam,
          hearingDate: "",
          partyName: partyParam,
        }),
    ],
  ];

  const resMap = {};
  let anyOk = false;
  let consecutiveNetErrors = 0;
  let lastError = "";

  for (let i = 0; i < orderedEndpoints.length; i++) {
    const [key, maxMs, url] = orderedEndpoints[i];
    const remaining = deadline - Date.now();
    if (remaining < 1_500) break;

    const r = await fetchText(url, Math.min(maxMs, remaining));
    resMap[key] = r;
    if (r.ok) {
      anyOk = true;
      consecutiveNetErrors = 0;
    } else if (r.networkError) {
      consecutiveNetErrors++;
      lastError = r.error || "Network timeout";
      if (i === 0 || consecutiveNetErrors >= 2) {
        break;
      }
    } else {
      consecutiveNetErrors = 0;
    }
  }

  if (!anyOk) {
    throw new Error(`LHC portal unreachable from sync worker (${lastError || "http_error"})`);
  }

  let lastHearingRows = resMap.last_hearing?.ok
    ? parseLastHearingRows(resMap.last_hearing.body, searchToken, isPartySearch)
    : [];
  const urgentRows = resMap.urgent?.ok
    ? parseCauseListRows(resMap.urgent.body, searchToken, "Urgent", seat.label, LHC_PORTAL_URLS.urgent, isPartySearch)
    : [];
  const supplyRows = resMap.supplementary?.ok
    ? parseCauseListRows(resMap.supplementary.body, searchToken, "Supplementary", seat.label, LHC_PORTAL_URLS.supplementary, isPartySearch)
    : [];
  const regularRows = resMap.regular?.ok
    ? parseCauseListRows(resMap.regular.body, searchToken, "Regular", seat.label, LHC_PORTAL_URLS.regular, isPartySearch)
    : [];
  let objectionRows = resMap.diary_objection?.ok
    ? parseDiaryObjectionRows(resMap.diary_objection.body, diaryDigits, seat.label, isPartySearch)
    : [];

  if (seat.fallbackBenches.length > 0 && lastHearingRows.length === 0 && deadline - Date.now() >= 2_500) {
    const benchLabels = { R: "Rawalpindi", M: "Multan", B: "Bahawalpur" };
    for (const rb of seat.fallbackBenches) {
      const remLh = deadline - Date.now();
      if (remLh < 2_000) break;

      const lhRes = await fetchText(
        "https://data.lhc.gov.pk/dynamic/case_status_result.php?" +
          new URLSearchParams({
            courtName: "All Courts",
            bench: rb,
            caseNumber: caseParam,
            hearingDate: "",
            partyName: partyParam,
          }),
        Math.min(4_000, remLh)
      );
      if (lhRes.ok) {
        const f = parseLastHearingRows(lhRes.body, searchToken, isPartySearch);
        if (f.length > 0) {
          lastHearingRows = f;
          break;
        }
      } else if (lhRes.networkError) {
        break;
      }

      const remObj = deadline - Date.now();
      if (objectionRows.length === 0 && remObj >= 2_000) {
        const objRes = await fetchText(
          "https://data.lhc.gov.pk/dynamic/diary_objection_result.php?" +
            new URLSearchParams({
              bench: rb,
              diaryNumber: isPartySearch ? "" : diaryDigits,
              diaryDate: "",
              lawyerCode: "",
              lawyerName: "",
              partyName: partyParam,
            }),
          Math.min(4_000, remObj)
        );
        if (objRes.ok) {
          const fo = parseDiaryObjectionRows(objRes.body, diaryDigits, benchLabels[rb] || "Lahore", isPartySearch);
          if (fo.length > 0) objectionRows = fo;
        } else if (objRes.networkError) {
          break;
        }
      }
    }
  }

  return mergeLhcResults(
    lastHearingRows,
    [...urgentRows, ...supplyRows, ...regularRows],
    objectionRows,
    courtCode,
    isPartySearch
  );
}

async function runScpLookup(caseNumber, caseYear) {
  const resp = await fetchText("https://scp.gov.pk/CauseListSearch");
  if (!resp.ok) return null;
  const m = resp.body.match(/id=["']MainContent_hfJsonData["'][^>]*value=["']([^"']+)["']/i);
  if (!m) return null;
  let decoded;
  try {
    decoded = JSON.parse(decodeHtmlEntities(m[1]));
  } catch {
    return null;
  }
  const needle = String(caseNumber || "").replace(/[\s.]+/g, "").toUpperCase();
  for (const group of decoded?.Groups || []) {
    const benchHeader = String(group.Header || "").replace(/\r?\n/g, " — ").trim().slice(0, 200);
    for (const sub of group.SubGroups || []) {
      const subLines = String(sub.SubHeader || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const hDate = subLines[0] || "";
      const listCode = subLines[1] || "";
      for (const item of sub.Cases || []) {
        const cNoRaw = String(item.CaseNo || "").replace(/\s+/g, " ").trim();
        const cNo = cNoRaw.replace(/[\s.]+/g, "").toUpperCase();
        const escNeedle = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const escYear = String(caseYear || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const needleMatch = cNo === needle || new RegExp(`(?:^|[^0-9])${escNeedle}(?:$|[^0-9])`, "i").test(cNo);
        const yearOk = !caseYear || new RegExp(`(?:^|[^0-9])${escYear}(?:$|[^0-9])`).test(cNo);
        if (cNo && needleMatch && yearOk) {
          const fixTime = String(item.FixTime || "").trim();
          const nextHearing = `${hDate}${fixTime ? ` at ${fixTime}` : ""}${listCode ? ` (${listCode})` : ""}`.trim();
          const sr = String(item.SNoDisp || "").trim();
          return {
            caseTitle: cNoRaw.slice(0, 300),
            petitionerVsRespondent: String(item.PartiesName || "").trim().slice(0, 320) || null,
            nextHearingDate: nextHearing.slice(0, 120) || null,
            benchJudge: (benchHeader || "Supreme Court of Pakistan Bench").slice(0, 240),
            caseStatus: (sr ? `Fixed on Supreme Court Cause List (Sr. #${sr})` : "Fixed on Supreme Court Cause List").slice(0, 240),
            resolvedCourtCode: "SCP",
            officialPortalUrl: "https://scp.gov.pk/OnlineCaseInformation",
            additionalMatches: null,
          };
        }
      }
    }
  }
  return null;
}

async function ensureAdminBearerToken(forceRefresh = false) {
  if (!forceRefresh && cachedAdminToken) return cachedAdminToken;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Admin credentials not configured.");
  }
  const res = await fetch(`${SITE_URL}/api/auth.php?action=login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Client-Mode": "worker",
    },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Admin login failed (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  const parsed = JSON.parse(text);
  const token = parsed?.data?.token || "";
  if (!token) {
    throw new Error("Admin login succeeded but did not return a JWT token.");
  }
  cachedAdminToken = token;
  return cachedAdminToken;
}

async function apiPost(action, body, allowRelogin = true) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (WORKER_KEY) {
    headers["X-Sync-Worker-Key"] = WORKER_KEY;
  } else {
    const token = await ensureAdminBearerToken(false);
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${SITE_URL}/api/cases.php?action=${encodeURIComponent(action)}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (res.status === 401 && !WORKER_KEY && allowRelogin) {
    await ensureAdminBearerToken(true);
    return apiPost(action, body, false);
  }
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return JSON.parse(text);
}

async function sendHeartbeat() {
  await apiPost("worker-heartbeat", {
    workerId: WORKER_ID,
    label: WORKER_LABEL,
    metadata: { hostname: os.hostname(), platform: process.platform, node: process.version },
  });
}

async function processJob(job) {
  const tag = `[Job ${job.id.slice(0, 8)}] ${job.courtCode} "${job.caseNumber}" (${job.caseYear || "any"})`;
  console.log(`${new Date().toISOString()} -> Processing ${tag}`);
  try {
    let data = null;
    if (LHC_SEATS[job.courtCode]) {
      data = await runLhcLookup(job.courtCode, job.caseNumber, job.caseYear);
    } else if (job.courtCode === "SCP") {
      data = await runScpLookup(job.caseNumber, job.caseYear);
    }

    if (data) {
      await apiPost("worker-complete", { jobId: job.id, status: "completed", result: data });
      console.log(`${new Date().toISOString()} -> FOUND ${tag}: ${data.caseTitle}`);
    } else {
      await apiPost("worker-complete", { jobId: job.id, status: "not_found" });
      console.log(`${new Date().toISOString()} -> NOT FOUND ${tag}`);
    }
  } catch (err) {
    console.error(`${new Date().toISOString()} -> FAILED ${tag}:`, err?.message || err);
    await apiPost("worker-complete", {
      jobId: job.id,
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
    }).catch(() => {});
  }
}

function acquireSingleInstanceLock() {
  const lockPath = path.join(os.tmpdir(), "rla-court-sync-worker.pid");
  if (fs.existsSync(lockPath)) {
    const existingPid = Number(fs.readFileSync(lockPath, "utf8").trim());
    if (Number.isInteger(existingPid) && existingPid > 0 && existingPid !== process.pid) {
      try {
        process.kill(existingPid, 0);
        console.log(`Sync worker is already running (PID ${existingPid}). Exiting duplicate instance.`);
        process.exit(0);
      } catch {
        // Stale PID file; take over lock
      }
    }
  }
  fs.writeFileSync(lockPath, String(process.pid), "utf8");
  const cleanup = () => {
    try {
      if (fs.existsSync(lockPath) && fs.readFileSync(lockPath, "utf8").trim() === String(process.pid)) {
        fs.unlinkSync(lockPath);
      }
    } catch {
      // Ignore cleanup errors
    }
  };
  process.on("exit", cleanup);
  process.on("SIGINT", () => {
    cleanup();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    cleanup();
    process.exit(0);
  });
}

async function main() {
  const hasAuth = Boolean(WORKER_KEY || (ADMIN_EMAIL && ADMIN_PASSWORD));
  if (!SITE_URL || !hasAuth) {
    console.error("====================================================================");
    console.error("MISSING CONFIGURATION FOR PAKISTAN CHAMBERS COURT SYNC WORKER");
    console.error("Create a file named `.env.worker` in the project folder with:");
    console.error("");
    console.error("  RLA_SITE_URL=https://rehmatlawassociates.com");
    console.error("  RLA_ADMIN_EMAIL=superadmin@rehmatlaw.pk");
    console.error("  RLA_ADMIN_PASSWORD=<your Counsel Portal password>");
    console.error("  # OR instead of admin login:");
    console.error("  # RLA_JWT_SECRET=<same JWT_SECRET from Hostinger api/config.local.php>");
    console.error("====================================================================");
    process.exit(1);
  }

  acquireSingleInstanceLock();

  logInfo(`Rehmat Law Associates — Pakistan Chambers Court Sync Worker (PID ${process.pid})`);
  logInfo(`Target Site : ${SITE_URL}`);
  logInfo(`Worker ID   : ${WORKER_ID}`);

  // Resilient startup connect loop (handles Windows boot before Wi-Fi/internet is ready)
  while (true) {
    try {
      await sendHeartbeat();
      logInfo("Connected & heartbeat registered.");
      break;
    } catch (err) {
      logInfo(`Waiting for network/site (${err?.message || err}); retrying in 5s...`);
      await new Promise((r) => setTimeout(r, 5_000));
    }
  }

  setInterval(() => {
    sendHeartbeat().catch((err) => {
      logInfo(`Heartbeat error: ${err?.message || err}`);
    });
  }, HEARTBEAT_INTERVAL_MS);

  while (true) {
    try {
      const resp = await apiPost("worker-poll", { workerId: WORKER_ID });
      const jobs = Array.isArray(resp?.jobs) ? resp.jobs : [];
      for (const job of jobs) {
        await processJob(job);
      }
    } catch (err) {
      logInfo(`Poll error: ${err?.message || err}`);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

main().catch((err) => {
  console.error("Fatal worker error:", err);
  process.exit(1);
});
