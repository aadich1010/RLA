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

const REQUEST_TIMEOUT_MS = 14_000;
const POLL_INTERVAL_MS = 1_000;
const HEARTBEAT_INTERVAL_MS = 15_000;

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

const SITE_URL = (process.env.RLA_SITE_URL || "").trim().replace(/\/+$/, "");
const DIRECT_KEY = (process.env.RLA_SYNC_WORKER_KEY || "").trim();
const JWT_SECRET = (process.env.RLA_JWT_SECRET || "").trim();
const WORKER_KEY =
  DIRECT_KEY ||
  (JWT_SECRET
    ? crypto.createHmac("sha256", JWT_SECRET).update("rla-court-sync-worker-v1").digest("hex")
    : "");

const WORKER_ID =
  (process.env.RLA_WORKER_ID || "").trim() ||
  `pk-chambers-${os.hostname().toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
const WORKER_LABEL =
  (process.env.RLA_WORKER_LABEL || "").trim() ||
  `Lahore Chambers PC (${os.hostname()})`;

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

function matchesCaseToken(candidate, searchToken) {
  const cleanCand = String(candidate || "").replace(/[\[\]]/g, " ").replace(/\s+/g, " ").trim();
  const cleanToken = String(searchToken || "").replace(/^[\[\s]+|[\]\s]+$/g, "");
  if (!cleanToken) return true;
  const escaped = cleanToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`(?:^|[\\s\\/\\[\\(])${escaped}(?:$|[\\s\\]\\)])`, "i").test(cleanCand)) {
    return true;
  }
  const cCand = cleanCand.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const cTok = cleanToken.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return Boolean(cTok) && (cCand === cTok || cCand.endsWith(cTok));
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
    if (!isPartySearch && diaryNeedle && diaryNo !== diaryNeedle && !diaryNo.includes(diaryNeedle)) {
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

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        Referer: "https://data.lhc.gov.pk/case_management/last_hearing_status",
      },
    });
    if (!res.ok) return { ok: false, body: "" };
    return { ok: true, body: await res.text() };
  } catch {
    return { ok: false, body: "" };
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

  const urls = {
    last_hearing:
      "https://data.lhc.gov.pk/dynamic/case_status_result.php?" +
      new URLSearchParams({
        courtName: "All Courts",
        bench: seat.bench,
        caseNumber: caseParam,
        hearingDate: "",
        partyName: partyParam,
      }),
    urgent:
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
    supplementary:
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
    regular:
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
    diary_objection:
      "https://data.lhc.gov.pk/dynamic/diary_objection_result.php?" +
      new URLSearchParams({
        bench: seat.bench,
        diaryNumber: isPartySearch ? "" : diaryDigits,
        diaryDate: "",
        lawyerCode: "",
        lawyerName: "",
        partyName: partyParam,
      }),
  };

  const entries = await Promise.all(
    Object.entries(urls).map(async ([k, u]) => [k, await fetchText(u)])
  );
  const resMap = Object.fromEntries(entries);

  let lastHearingRows = resMap.last_hearing.ok
    ? parseLastHearingRows(resMap.last_hearing.body, searchToken, isPartySearch)
    : [];
  const urgentRows = resMap.urgent.ok
    ? parseCauseListRows(resMap.urgent.body, searchToken, "Urgent", seat.label, LHC_PORTAL_URLS.urgent, isPartySearch)
    : [];
  const supplyRows = resMap.supplementary.ok
    ? parseCauseListRows(resMap.supplementary.body, searchToken, "Supplementary", seat.label, LHC_PORTAL_URLS.supplementary, isPartySearch)
    : [];
  const regularRows = resMap.regular.ok
    ? parseCauseListRows(resMap.regular.body, searchToken, "Regular", seat.label, LHC_PORTAL_URLS.regular, isPartySearch)
    : [];
  let objectionRows = resMap.diary_objection.ok
    ? parseDiaryObjectionRows(resMap.diary_objection.body, diaryDigits, seat.label, isPartySearch)
    : [];

  if (seat.fallbackBenches.length > 0 && lastHearingRows.length === 0) {
    const benchLabels = { R: "Rawalpindi", M: "Multan", B: "Bahawalpur" };
    const regEntries = await Promise.all(
      seat.fallbackBenches.flatMap((rb) => [
        fetchText(
          "https://data.lhc.gov.pk/dynamic/case_status_result.php?" +
            new URLSearchParams({
              courtName: "All Courts",
              bench: rb,
              caseNumber: caseParam,
              hearingDate: "",
              partyName: partyParam,
            })
        ).then((r) => [`lh_${rb}`, r]),
        fetchText(
          "https://data.lhc.gov.pk/dynamic/diary_objection_result.php?" +
            new URLSearchParams({
              bench: rb,
              diaryNumber: isPartySearch ? "" : diaryDigits,
              diaryDate: "",
              lawyerCode: "",
              lawyerName: "",
              partyName: partyParam,
            })
        ).then((r) => [`obj_${rb}`, r]),
      ])
    );
    const regMap = Object.fromEntries(regEntries);
    for (const rb of seat.fallbackBenches) {
      if (lastHearingRows.length === 0 && regMap[`lh_${rb}`]?.ok) {
        const f = parseLastHearingRows(regMap[`lh_${rb}`].body, searchToken, isPartySearch);
        if (f.length > 0) lastHearingRows = f;
      }
      if (objectionRows.length === 0 && regMap[`obj_${rb}`]?.ok) {
        const fo = parseDiaryObjectionRows(regMap[`obj_${rb}`].body, diaryDigits, benchLabels[rb] || "Lahore", isPartySearch);
        if (fo.length > 0) objectionRows = fo;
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
        if (cNo && cNo.includes(needle) && (!caseYear || cNo.includes(caseYear))) {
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

async function apiPost(action, body) {
  const res = await fetch(`${SITE_URL}/api/cases.php?action=${encodeURIComponent(action)}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Sync-Worker-Key": WORKER_KEY,
    },
    body: JSON.stringify(body),
  });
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

async function main() {
  if (!SITE_URL || !WORKER_KEY) {
    console.error("====================================================================");
    console.error("MISSING CONFIGURATION FOR PAKISTAN CHAMBERS COURT SYNC WORKER");
    console.error("Create a file named `.env.worker` in the project folder with:");
    console.error("");
    console.error("  RLA_SITE_URL=https://your-hostinger-domain.com");
    console.error("  RLA_JWT_SECRET=<same JWT_SECRET from Hostinger api/config.php>");
    console.error("  # (or RLA_SYNC_WORKER_KEY=<COURT_SYNC_WORKER_KEY from config.local.php>)");
    console.error("====================================================================");
    process.exit(1);
  }

  console.log(`Rehmat Law Associates — Pakistan Chambers Court Sync Worker`);
  console.log(`Target Site : ${SITE_URL}`);
  console.log(`Worker ID   : ${WORKER_ID}`);

  await sendHeartbeat();
  console.log(`${new Date().toISOString()} -> Connected & heartbeat registered.`);

  setInterval(() => {
    sendHeartbeat().catch((err) => {
      console.error(`${new Date().toISOString()} -> Heartbeat error:`, err?.message || err);
    });
  }, HEARTBEAT_INTERVAL_MS);

  while (true) {
    try {
      const resp = await apiPost("worker-poll", { workerId: WORKER_ID });
      const jobs = Array.isArray(resp?.jobs) ? resp.jobs : [];
      if (jobs.length > 0) {
        await Promise.all(jobs.map((job) => processJob(job)));
      }
    } catch (err) {
      console.error(`${new Date().toISOString()} -> Poll error:`, err?.message || err);
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

main().catch((err) => {
  console.error("Fatal worker error:", err);
  process.exit(1);
});
