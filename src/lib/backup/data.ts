import "server-only";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CASE_FOR_OPTIONS,
  getCourtByCode,
  getCourtCodeByName,
  isValidCourtCode,
} from "@/config/courts";
import { extractYouTubeId, isValidYouTubeId } from "@/lib/youtube";
import { sanitizePlainText } from "@/lib/utils/sanitize";
import {
  getLatestPreviousHearingDate,
  normalizePreviousHearingDates,
} from "@/lib/utils/rla-case";
import { buildXlsxWorkbook, parseXlsxWorkbook } from "@/lib/backup/xlsx";
import type {
  ChambersBackupCounts,
  ChambersBackupData,
  ChambersBackupPayload,
} from "@/lib/backup/types";
import type {
  CaseForOption,
  CourtCode,
  Database,
  DeletedRecordSourceTable,
  InquiryStatus,
  TrackedCaseSourceType,
} from "@/types/database";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_INQUIRY_STATUSES = new Set<InquiryStatus>([
  "pending",
  "contacted",
  "closed",
]);
const VALID_SOURCE_TABLES = new Set<DeletedRecordSourceTable>([
  "rla_cases",
  "tracked_cases",
  "inquiries",
  "legal_videos",
]);
const VALID_SOURCE_TYPES = new Set<TrackedCaseSourceType>([
  "manual",
  "court_portal",
]);

export const MAX_BACKUP_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

function toOptionalStr(value: unknown, maxLen = 4000): string | null {
  if (value === null || value === undefined) return null;
  const cleaned = sanitizePlainText(String(value));
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

function toOptionalIsoDate(value: unknown): string | null {
  const str = toOptionalStr(value, 32);
  if (!str) return null;
  const candidate = str.slice(0, 10);
  return ISO_DATE_REGEX.test(candidate) ? candidate : null;
}

function toBool(value: unknown, fallback = true): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    if (lower === "true" || lower === "yes" || lower === "1" || lower === "published") {
      return true;
    }
    if (lower === "false" || lower === "no" || lower === "0" || lower === "draft") {
      return false;
    }
  }
  return fallback;
}

function pickField(record: Record<string, unknown>, keys: string[]): unknown {
  const loweredMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(record)) {
    loweredMap.set(k.trim().toLowerCase(), v);
  }
  for (const key of keys) {
    const val = loweredMap.get(key.toLowerCase());
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return val;
    }
  }
  return undefined;
}

function formatDateDisplay(value: string | null | undefined): string {
  if (!value) return "—";
  const str = value.trim();
  if (!str) return "—";
  const parsed = new Date(str.length === 10 ? `${str}T00:00:00Z` : str);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Collects all Counsel Portal database tables into a single verified backup snapshot.
 */
export async function collectChambersBackupData(
  adminEmail: string
): Promise<ChambersBackupPayload> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Database connection is unavailable.");
  }

  const [
    rlaRes,
    trackedRes,
    inquiriesRes,
    videosRes,
    deletedRes,
    settingsRes,
  ] = await Promise.all([
    supabase
      .from("rla_cases")
      .select("*")
      .order("serial_number", { ascending: true })
      .limit(5000),
    supabase
      .from("tracked_cases")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(5000),
    supabase
      .from("inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5000),
    supabase
      .from("legal_videos")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5000),
    supabase
      .from("deleted_records")
      .select("*")
      .order("deleted_at", { ascending: false })
      .limit(5000),
    supabase.from("site_settings").select("*").limit(10),
  ]);

  if (
    rlaRes.error ||
    trackedRes.error ||
    inquiriesRes.error ||
    videosRes.error ||
    deletedRes.error ||
    settingsRes.error
  ) {
    throw new Error("Failed to read one or more database tables for backup.");
  }

  const data: ChambersBackupData = {
    rla_cases: rlaRes.data ?? [],
    tracked_cases: trackedRes.data ?? [],
    inquiries: inquiriesRes.data ?? [],
    legal_videos: videosRes.data ?? [],
    deleted_records: deletedRes.data ?? [],
    site_settings: settingsRes.data ?? [],
  };

  const counts: ChambersBackupCounts = {
    rlaCases: data.rla_cases.length,
    trackedCases: data.tracked_cases.length,
    inquiries: data.inquiries.length,
    legalVideos: data.legal_videos.length,
    deletedRecords: data.deleted_records.length,
    siteSettings: data.site_settings.length,
  };

  return {
    schemaVersion: 1,
    application: "Rehmat Law Associates Admin CMS",
    exportedAt: new Date().toISOString(),
    exportedBy: adminEmail,
    counts,
    data,
  };
}

/**
 * Generates a native multi-sheet Excel (.xlsx) backup workbook.
 */
export function buildChambersExcelBuffer(backup: ChambersBackupPayload): Buffer {
  const { data } = backup;

  return buildXlsxWorkbook([
    {
      name: "RLA Cases",
      headers: [
        "id",
        "serial_number",
        "case_number",
        "year",
        "case_title",
        "petitioner_name",
        "respondent_name",
        "petitioner_bold",
        "respondent_bold",
        "referred_by_name",
        "referred_by_phone",
        "court_code",
        "court_name",
        "location",
        "case_for",
        "previous_hearing_date",
        "previous_hearing_dates",
        "current_hearing_date",
        "next_hearing_date",
        "category",
        "summary",
        "outcome",
        "bench_judge",
        "case_status",
        "pdf_url",
        "pdf_storage_path",
        "is_published",
        "clerk_notes",
        "created_at",
      ],
      rows: data.rla_cases.map((r) => [
        r.id,
        r.serial_number,
        r.case_number,
        r.year ?? r.case_year,
        r.case_title,
        r.petitioner_name,
        r.respondent_name,
        r.petitioner_bold,
        r.respondent_bold,
        r.referred_by_name,
        r.referred_by_phone,
        r.court_code,
        r.court_name,
        r.location,
        r.case_for,
        r.previous_hearing_date,
        normalizePreviousHearingDates(
          r.previous_hearing_dates,
          r.previous_hearing_date
        ).join(", "),
        r.current_hearing_date,
        r.next_hearing_date,
        r.category,
        r.summary,
        r.outcome,
        r.bench_judge,
        r.case_status,
        r.pdf_url,
        r.pdf_storage_path,
        r.is_published,
        r.clerk_notes,
        r.created_at,
      ]),
    },
    {
      name: "Tracked Cases",
      headers: [
        "id",
        "court_code",
        "court_name",
        "case_number",
        "case_year",
        "case_title",
        "petitioner_vs_respondent",
        "next_hearing_date",
        "bench_judge",
        "case_status",
        "source_type",
        "source_portal_url",
        "clerk_notes",
        "last_synced_at",
      ],
      rows: data.tracked_cases.map((r) => [
        r.id,
        r.court_code,
        r.court_name,
        r.case_number,
        r.case_year,
        r.case_title,
        r.petitioner_vs_respondent,
        r.next_hearing_date,
        r.bench_judge,
        r.case_status,
        r.source_type,
        r.source_portal_url,
        r.clerk_notes,
        r.last_synced_at,
      ]),
    },
    {
      name: "Inquiries",
      headers: [
        "id",
        "full_name",
        "phone",
        "email",
        "practice_area",
        "message",
        "status",
        "internal_notes",
        "created_at",
      ],
      rows: data.inquiries.map((r) => [
        r.id,
        r.full_name,
        r.phone,
        r.email,
        r.practice_area,
        r.message,
        r.status,
        r.internal_notes,
        r.created_at,
      ]),
    },
    {
      name: "Legal Videos",
      headers: [
        "id",
        "title",
        "youtube_url",
        "youtube_video_id",
        "video_url",
        "video_storage_path",
        "category",
        "description",
        "is_published",
        "created_at",
      ],
      rows: data.legal_videos.map((r) => [
        r.id,
        r.title,
        r.youtube_url,
        r.youtube_video_id,
        r.video_url,
        r.video_storage_path,
        r.category,
        r.description,
        r.is_published,
        r.created_at,
      ]),
    },
    {
      name: "Deleted Cases",
      headers: [
        "id",
        "source_table",
        "source_record_id",
        "serial_number",
        "case_number",
        "title",
        "court_name",
        "location",
        "deleted_by_email",
        "deleted_at",
        "record_data",
      ],
      rows: data.deleted_records.map((r) => [
        r.id,
        r.source_table,
        r.source_record_id,
        r.serial_number,
        r.case_number,
        r.title,
        r.court_name,
        r.location,
        r.deleted_by_email,
        r.deleted_at,
        JSON.stringify(r.record_data ?? {}),
      ]),
    },
    {
      name: "Site Settings",
      headers: [
        "id",
        "firm_name",
        "tagline",
        "phone",
        "whatsapp_number",
        "email",
        "office_address",
        "office_hours",
        "google_maps_embed_url",
        "linkedin_url",
        "facebook_url",
        "x_url",
        "youtube_channel_url",
        "seo_default_title",
        "seo_default_description",
        "verification_notice",
      ],
      rows: data.site_settings.map((r) => [
        r.id,
        r.firm_name,
        r.tagline,
        r.phone,
        r.whatsapp_number,
        r.email,
        r.office_address,
        r.office_hours,
        r.google_maps_embed_url,
        r.linkedin_url,
        r.facebook_url,
        r.x_url,
        r.youtube_channel_url,
        r.seo_default_title,
        r.seo_default_description,
        r.verification_notice,
      ]),
    },
  ]);
}

/**
 * Generates an archival landscape A4 PDF Backup Report with sequential Sr. No.
 * (1, 2, 3...) and Category column hidden across all tables.
 */
export function buildChambersPdfBuffer(backup: ChambersBackupPayload): Buffer {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [10, 17, 40];
  const gold: [number, number, number] = [197, 160, 89];
  const slate: [number, number, number] = [71, 85, 105];

  // Branded Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.8);
  doc.line(0, 28, pageWidth, 28);

  doc.setTextColor(250, 249, 246);
  doc.setFont("times", "bold");
  doc.setFontSize(17);
  doc.text("REHMAT LAW ASSOCIATES", 14, 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(197, 160, 89);
  doc.text("ADVOCATES & LEGAL CONSULTANTS  |  LAHORE, PAKISTAN", 14, 18);

  doc.setTextColor(250, 249, 246);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("COMPLETE CHAMBERS DATA BACKUP", pageWidth - 14, 12, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(215, 222, 232);
  doc.text(
    `Generated: ${formatDateDisplay(backup.exportedAt)}  |  By: ${backup.exportedBy}`,
    pageWidth - 14,
    18,
    { align: "right" }
  );

  // Summary Strip
  const summaryLine = `RLA Cases: ${backup.counts.rlaCases}   |   Tracked Cases: ${backup.counts.trackedCases}   |   Inquiries: ${backup.counts.inquiries}   |   Legal Videos: ${backup.counts.legalVideos}   |   Deleted Archive: ${backup.counts.deletedRecords}`;
  doc.setFillColor(244, 241, 234);
  doc.rect(14, 33, pageWidth - 28, 9, "F");
  doc.setTextColor(...navy);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(summaryLine, 18, 38.8);

  let cursorY = 48;

  const getNextY = (fallback: number) => {
    const last = (doc as unknown as { lastAutoTable?: { finalY?: number } })
      .lastAutoTable;
    return (last?.finalY ?? fallback) + 10;
  };

  const renderSectionTitle = (title: string) => {
    if (cursorY > 175) {
      doc.addPage();
      cursorY = 18;
    }
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...navy);
    doc.text(title, 14, cursorY);
    doc.setDrawColor(...gold);
    doc.setLineWidth(0.4);
    doc.line(14, cursorY + 1.8, pageWidth - 14, cursorY + 1.8);
    cursorY += 5;
  };

  // 1. RLA Cases Table (Sequential Sr. No. 1, 2, 3... — Category column hidden)
  renderSectionTitle(`1. RLA Cases Docket (${backup.data.rla_cases.length})`);
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Case No.",
        "Case Title",
        "Court & Location",
        "For",
        "Hearing Dates",
        "Outcome",
      ],
    ],
    body:
      backup.data.rla_cases.length > 0
        ? backup.data.rla_cases.map((r, idx) => {
            const titleText =
              r.case_title?.trim() ||
              [r.petitioner_name, r.respondent_name].filter(Boolean).join(" V/s ") ||
              "—";
            const caseNo = [r.case_number, r.year ?? r.case_year]
              .filter(Boolean)
              .join(" / ");
            const courtLoc = [r.court_name, r.location].filter(Boolean).join("\n");
            const prevDates = normalizePreviousHearingDates(
              r.previous_hearing_dates,
              r.previous_hearing_date
            );
            const hearings = [
              prevDates.length > 0
                ? `Prev: ${prevDates.map((d) => formatDateDisplay(d)).join(", ")}`
                : null,
              r.current_hearing_date
                ? `Curr: ${formatDateDisplay(r.current_hearing_date)}`
                : null,
              r.next_hearing_date
                ? `Next: ${formatDateDisplay(r.next_hearing_date)}`
                : null,
            ]
              .filter(Boolean)
              .join("\n");
            return [
              String(idx + 1),
              caseNo || "—",
              titleText,
              courtLoc || "—",
              r.case_for || "—",
              hearings || "—",
              r.outcome || r.case_status || "—",
            ];
          })
        : [["—", "No RLA cases recorded.", "", "", "", "", ""]],
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: navy,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: navy,
      textColor: [250, 249, 246],
      fontStyle: "bold",
      fontSize: 7.5,
    },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 32 },
      4: { cellWidth: 22 },
      5: { cellWidth: 42 },
    },
  });
  cursorY = getNextY(cursorY);

  // 2. Tracked Cases Registry
  renderSectionTitle(
    `2. Tracked Cases Registry (${backup.data.tracked_cases.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Court",
        "Case No. / Year",
        "Case Title / Parties",
        "Next Hearing",
        "Bench / Judge",
        "Status",
      ],
    ],
    body:
      backup.data.tracked_cases.length > 0
        ? backup.data.tracked_cases.map((r, idx) => [
            String(idx + 1),
            r.court_name || r.court_code,
            `${r.case_number} / ${r.case_year}`,
            r.case_title || r.petitioner_vs_respondent || "—",
            r.next_hearing_date || "—",
            r.bench_judge || "—",
            r.case_status || "—",
          ])
        : [["—", "No tracked cases recorded.", "", "", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 } },
  });
  cursorY = getNextY(cursorY);

  // 3. Client Inquiries
  renderSectionTitle(
    `3. Client Consultation Inquiries (${backup.data.inquiries.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Client Name",
        "Phone",
        "Email",
        "Status",
        "Date",
        "Matter Summary",
      ],
    ],
    body:
      backup.data.inquiries.length > 0
        ? backup.data.inquiries.map((r, idx) => [
            String(idx + 1),
            r.full_name,
            r.phone,
            r.email || "—",
            r.status.toUpperCase(),
            formatDateDisplay(r.created_at),
            r.message,
          ])
        : [["—", "No inquiries recorded.", "", "", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 }, 6: { cellWidth: 85 } },
  });
  cursorY = getNextY(cursorY);

  // 4. Legal Videos (No Category column)
  renderSectionTitle(
    `4. Legal Insights Video Library (${backup.data.legal_videos.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [["Sr. No.", "Video Title", "Source / URL", "Visibility", "Added On"]],
    body:
      backup.data.legal_videos.length > 0
        ? backup.data.legal_videos.map((r, idx) => [
            String(idx + 1),
            r.title?.trim() || "Legal Insight Video",
            [r.youtube_url, r.video_url].filter(Boolean).join("\n") || "—",
            r.is_published ? "Published" : "Draft",
            formatDateDisplay(r.created_at),
          ])
        : [["—", "No legal videos recorded.", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 } },
  });
  cursorY = getNextY(cursorY);

  // 5. Deleted Cases Archive
  renderSectionTitle(
    `5. Deleted Cases Archive (${backup.data.deleted_records.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Source Folder",
        "Reference No.",
        "Title",
        "Court / Area",
        "Deleted On",
      ],
    ],
    body:
      backup.data.deleted_records.length > 0
        ? backup.data.deleted_records.map((r, idx) => [
            String(idx + 1),
            r.source_table,
            r.case_number || "—",
            r.title || "—",
            r.court_name || "—",
            formatDateDisplay(r.deleted_at),
          ])
        : [["—", "No deleted archive records.", "", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 } },
  });

  // Page numbers footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...slate);
    doc.text(
      `Rehmat Law Associates — Confidential Chambers Backup   |   Page ${p} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 7,
      { align: "center" }
    );
  }

  return Buffer.from(doc.output("arraybuffer"));
}

// ----------------------------------------------------------------------------
// BACKUP UPLOAD PARSING & SAFE RESTORE (JSON & EXCEL .xlsx)
// ----------------------------------------------------------------------------
export interface ParsedBackupImport {
  fileName: string;
  format: "json" | "excel";
  exportedAt: string | null;
  counts: ChambersBackupCounts;
  totalRecords: number;
  raw: {
    rla_cases: Record<string, unknown>[];
    tracked_cases: Record<string, unknown>[];
    inquiries: Record<string, unknown>[];
    legal_videos: Record<string, unknown>[];
    deleted_records: Record<string, unknown>[];
    site_settings: Record<string, unknown>[];
  };
}

function asRecordArray(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null && !Array.isArray(item)
  );
}

export async function parseBackupUploadFile(
  file: File
): Promise<ParsedBackupImport> {
  if (!file || file.size === 0) {
    throw new Error("Uploaded backup file is empty.");
  }

  if (file.size > MAX_BACKUP_UPLOAD_BYTES) {
    throw new Error("Backup file exceeds the 4 MB upload limit.");
  }

  const lowerName = file.name.trim().toLowerCase();
  const isJson = lowerName.endsWith(".json");
  const isXlsx = lowerName.endsWith(".xlsx");

  if (!isJson && !isXlsx) {
    throw new Error(
      "Please upload a valid .json or .xlsx backup file exported from Counsel Portal."
    );
  }

  const raw: ParsedBackupImport["raw"] = {
    rla_cases: [],
    tracked_cases: [],
    inquiries: [],
    legal_videos: [],
    deleted_records: [],
    site_settings: [],
  };
  let exportedAt: string | null = null;

  if (isJson) {
    let parsed: unknown;
    try {
      const text = await file.text();
      parsed = JSON.parse(text);
    } catch {
      throw new Error("Invalid JSON file. Could not parse backup contents.");
    }

    if (typeof parsed !== "object" || parsed === null) {
      throw new Error("Backup JSON must be an object or array of records.");
    }

    if (Array.isArray(parsed)) {
      raw.rla_cases = asRecordArray(parsed);
    } else {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.exportedAt === "string") {
        exportedAt = obj.exportedAt;
      }
      const source =
        typeof obj.data === "object" && obj.data !== null && !Array.isArray(obj.data)
          ? (obj.data as Record<string, unknown>)
          : obj;

      raw.rla_cases = asRecordArray(source.rla_cases ?? source.rlaCases);
      raw.tracked_cases = asRecordArray(
        source.tracked_cases ?? source.trackedCases
      );
      raw.inquiries = asRecordArray(source.inquiries);
      raw.legal_videos = asRecordArray(source.legal_videos ?? source.legalVideos);
      raw.deleted_records = asRecordArray(
        source.deleted_records ?? source.deletedRecords
      );
      raw.site_settings = asRecordArray(
        source.site_settings ?? source.siteSettings
      );
    }
  } else {
    const buffer = Buffer.from(await file.arrayBuffer());
    const sheets = parseXlsxWorkbook(buffer);

    for (const sheet of sheets) {
      const key = sheet.name.trim().toLowerCase().replace(/[\s_-]+/g, "");
      if (key.includes("rlacase") || key === "cases") {
        raw.rla_cases.push(...sheet.rows);
      } else if (key.includes("tracked")) {
        raw.tracked_cases.push(...sheet.rows);
      } else if (key.includes("inquir")) {
        raw.inquiries.push(...sheet.rows);
      } else if (key.includes("video")) {
        raw.legal_videos.push(...sheet.rows);
      } else if (key.includes("deleted")) {
        raw.deleted_records.push(...sheet.rows);
      } else if (key.includes("setting")) {
        raw.site_settings.push(...sheet.rows);
      } else if (sheets.length === 1) {
        // Single-sheet Excel upload defaults to RLA Cases import
        raw.rla_cases.push(...sheet.rows);
      }
    }
  }

  const counts: ChambersBackupCounts = {
    rlaCases: raw.rla_cases.length,
    trackedCases: raw.tracked_cases.length,
    inquiries: raw.inquiries.length,
    legalVideos: raw.legal_videos.length,
    deletedRecords: raw.deleted_records.length,
    siteSettings: raw.site_settings.length,
  };

  const totalRecords =
    counts.rlaCases +
    counts.trackedCases +
    counts.inquiries +
    counts.legalVideos +
    counts.deletedRecords +
    counts.siteSettings;

  if (totalRecords === 0) {
    throw new Error(
      "No recognizable chambers backup records were found in this file."
    );
  }

  return {
    fileName: file.name,
    format: isJson ? "json" : "excel",
    exportedAt,
    counts,
    totalRecords,
    raw,
  };
}

/**
 * Safely restores / merges parsed backup records into Supabase without wiping existing rows.
 */
export async function restoreChambersBackupData(
  parsed: ParsedBackupImport,
  adminUserId: string
): Promise<{
  restored: ChambersBackupCounts;
  totalRestored: number;
  warnings: string[];
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Database connection is unavailable.");
  }

  const restored: ChambersBackupCounts = {
    rlaCases: 0,
    trackedCases: 0,
    inquiries: 0,
    legalVideos: 0,
    deletedRecords: 0,
    siteSettings: 0,
  };
  const warnings: string[] = [];

  // 1. Restore RLA Cases (upsert rows with valid UUID, insert new rows without UUID)
  if (parsed.raw.rla_cases.length > 0) {
    const upsertRows: Database["public"]["Tables"]["rla_cases"]["Insert"][] = [];
    const insertRows: Database["public"]["Tables"]["rla_cases"]["Insert"][] = [];

    for (const row of parsed.raw.rla_cases) {
      const idRaw = pickField(row, ["id"]);
      const courtName = toOptionalStr(
        pickField(row, ["court_name", "courtName", "Court"]),
        160
      );
      const courtCodeRaw = toOptionalStr(
        pickField(row, ["court_code", "courtCode"]),
        40
      );
      const resolvedCourtCode: CourtCode | null =
        (courtCodeRaw && isValidCourtCode(courtCodeRaw) ? courtCodeRaw : null) ??
        getCourtCodeByName(courtName);

      const caseForRaw = toOptionalStr(
        pickField(row, ["case_for", "caseFor", "For"]),
        60
      );
      const caseFor: CaseForOption | null =
        caseForRaw && (CASE_FOR_OPTIONS as readonly string[]).includes(caseForRaw)
          ? (caseForRaw as CaseForOption)
          : null;

      const petitioner = toOptionalStr(
        pickField(row, ["petitioner_name", "petitionerName", "Petitioner"]),
        140
      );
      const respondent = toOptionalStr(
        pickField(row, ["respondent_name", "respondentName", "Respondent"]),
        140
      );
      const rawTitle = toOptionalStr(
        pickField(row, ["case_title", "caseTitle", "Case Title", "Title"]),
        300
      );
      const combinedTitle =
        rawTitle ??
        ([petitioner, respondent].filter(Boolean).join(" V/s ") || null);

      const yearVal = toOptionalStr(
        pickField(row, ["year", "case_year", "caseYear", "Year"]),
        10
      );
      const cleanYear = yearVal && /^\d{4}$/.test(yearVal) ? yearVal : null;

      const sourceTypeRaw = toOptionalStr(
        pickField(row, ["source_type", "sourceType"]),
        20
      );
      const sourceType: TrackedCaseSourceType =
        sourceTypeRaw &&
        VALID_SOURCE_TYPES.has(sourceTypeRaw as TrackedCaseSourceType)
          ? (sourceTypeRaw as TrackedCaseSourceType)
          : "manual";

      const legacyPrevDate = toOptionalIsoDate(
        pickField(row, ["previous_hearing_date", "previousHearingDate"])
      );
      const restoredPrevDates = normalizePreviousHearingDates(
        pickField(row, [
          "previous_hearing_dates",
          "previousHearingDates",
          "Previous Dates of Hearing",
        ]),
        legacyPrevDate
      );

      const payload: Database["public"]["Tables"]["rla_cases"]["Insert"] = {
        court_code: resolvedCourtCode,
        court_name:
          courtName ??
          (resolvedCourtCode ? getCourtByCode(resolvedCourtCode).name : null),
        case_number: toOptionalStr(
          pickField(row, ["case_number", "caseNumber", "Case No", "Case No."]),
          120
        ),
        case_year: cleanYear,
        year: cleanYear,
        case_title: combinedTitle ?? "",
        petitioner_name: petitioner,
        respondent_name: respondent,
        petitioner_bold: toBool(
          pickField(row, ["petitioner_bold", "petitionerBold"]),
          false
        ),
        respondent_bold: toBool(
          pickField(row, ["respondent_bold", "respondentBold"]),
          false
        ),
        petitioner_vs_respondent: combinedTitle,
        referred_by_name: toOptionalStr(
          pickField(row, ["referred_by_name", "referredByName", "Referred By Name"]),
          160
        ),
        referred_by_phone: toOptionalStr(
          pickField(row, [
            "referred_by_phone",
            "referredByPhone",
            "Referred By Phone",
          ]),
          40
        ),
        location: toOptionalStr(pickField(row, ["location", "Location"]), 200),
        previous_hearing_date:
          getLatestPreviousHearingDate(restoredPrevDates) ?? legacyPrevDate,
        previous_hearing_dates: restoredPrevDates,
        current_hearing_date: toOptionalIsoDate(
          pickField(row, ["current_hearing_date", "currentHearingDate"])
        ),
        next_hearing_date: toOptionalIsoDate(
          pickField(row, ["next_hearing_date", "nextHearingDate"])
        ),
        case_for: caseFor,
        category: toOptionalStr(pickField(row, ["category", "Category"]), 120),
        summary: toOptionalStr(pickField(row, ["summary", "Summary"]), 4000),
        outcome: toOptionalStr(pickField(row, ["outcome", "Outcome"]), 500),
        pdf_url: toOptionalStr(pickField(row, ["pdf_url", "pdfUrl"]), 1000),
        pdf_storage_path: toOptionalStr(
          pickField(row, ["pdf_storage_path", "pdfStoragePath"]),
          500
        ),
        is_published: toBool(
          pickField(row, ["is_published", "isPublished"]),
          true
        ),
        bench_judge: toOptionalStr(
          pickField(row, ["bench_judge", "benchJudge"]),
          200
        ),
        case_status: toOptionalStr(
          pickField(row, ["case_status", "caseStatus"]),
          200
        ),
        source_type: sourceType,
        source_portal_url: toOptionalStr(
          pickField(row, ["source_portal_url", "sourcePortalUrl"]),
          500
        ),
        clerk_notes: toOptionalStr(
          pickField(row, ["clerk_notes", "clerkNotes"]),
          2000
        ),
        updated_by: adminUserId,
      };

      if (isUuid(idRaw)) {
        upsertRows.push({ ...payload, id: idRaw.trim() });
      } else {
        insertRows.push({ ...payload, created_by: adminUserId });
      }
    }

    if (upsertRows.length > 0) {
      const { error } = await supabase
        .from("rla_cases")
        .upsert(upsertRows, { onConflict: "id" });
      if (error) {
        warnings.push(`RLA Cases upsert error: ${error.message}`);
      } else {
        restored.rlaCases += upsertRows.length;
      }
    }

    if (insertRows.length > 0) {
      const { error } = await supabase.from("rla_cases").insert(insertRows);
      if (error) {
        warnings.push(`RLA Cases insert error: ${error.message}`);
      } else {
        restored.rlaCases += insertRows.length;
      }
    }
  }

  // 2. Restore Tracked Cases (upsert on natural unique key court_code,case_number,case_year)
  if (parsed.raw.tracked_cases.length > 0) {
    const trackedRows: Database["public"]["Tables"]["tracked_cases"]["Insert"][] =
      [];

    for (const row of parsed.raw.tracked_cases) {
      const courtCodeRaw = toOptionalStr(
        pickField(row, ["court_code", "courtCode"]),
        40
      );
      const courtNameRaw = toOptionalStr(
        pickField(row, ["court_name", "courtName"]),
        160
      );
      const courtCode: CourtCode =
        (courtCodeRaw && isValidCourtCode(courtCodeRaw) ? courtCodeRaw : null) ??
        getCourtCodeByName(courtNameRaw) ??
        "LHC";

      const caseNumber = toOptionalStr(
        pickField(row, ["case_number", "caseNumber"]),
        80
      );
      const caseYearRaw = toOptionalStr(
        pickField(row, ["case_year", "caseYear", "year"]),
        10
      );
      const caseYear =
        caseYearRaw && /^\d{4}$/.test(caseYearRaw)
          ? caseYearRaw
          : String(new Date().getFullYear());

      if (!caseNumber) continue;

      const sourceTypeRaw = toOptionalStr(
        pickField(row, ["source_type", "sourceType"]),
        20
      );
      const sourceType: TrackedCaseSourceType =
        sourceTypeRaw &&
        VALID_SOURCE_TYPES.has(sourceTypeRaw as TrackedCaseSourceType)
          ? (sourceTypeRaw as TrackedCaseSourceType)
          : "manual";

      trackedRows.push({
        court_code: courtCode,
        court_name: courtNameRaw ?? getCourtByCode(courtCode).name,
        case_number: caseNumber,
        case_year: caseYear,
        case_title: toOptionalStr(
          pickField(row, ["case_title", "caseTitle"]),
          300
        ),
        petitioner_vs_respondent: toOptionalStr(
          pickField(row, ["petitioner_vs_respondent", "petitionerVsRespondent"]),
          300
        ),
        next_hearing_date: toOptionalStr(
          pickField(row, ["next_hearing_date", "nextHearingDate"]),
          100
        ),
        bench_judge: toOptionalStr(
          pickField(row, ["bench_judge", "benchJudge"]),
          200
        ),
        case_status: toOptionalStr(
          pickField(row, ["case_status", "caseStatus"]),
          200
        ),
        source_type: sourceType,
        source_portal_url: toOptionalStr(
          pickField(row, ["source_portal_url", "sourcePortalUrl"]),
          500
        ),
        clerk_notes: toOptionalStr(
          pickField(row, ["clerk_notes", "clerkNotes"]),
          2000
        ),
        last_synced_at: toOptionalStr(
          pickField(row, ["last_synced_at", "lastSyncedAt"]),
          64
        ),
        updated_by: adminUserId,
      });
    }

    if (trackedRows.length > 0) {
      const { error } = await supabase
        .from("tracked_cases")
        .upsert(trackedRows, { onConflict: "court_code,case_number,case_year" });
      if (error) {
        warnings.push(`Tracked Cases restore error: ${error.message}`);
      } else {
        restored.trackedCases += trackedRows.length;
      }
    }
  }

  // 3. Restore Inquiries
  if (parsed.raw.inquiries.length > 0) {
    const upsertInq: Database["public"]["Tables"]["inquiries"]["Insert"][] = [];
    const insertInq: Database["public"]["Tables"]["inquiries"]["Insert"][] = [];

    for (const row of parsed.raw.inquiries) {
      const fullName = toOptionalStr(
        pickField(row, ["full_name", "fullName", "Name"]),
        160
      );
      const phone = toOptionalStr(pickField(row, ["phone", "Phone"]), 40);
      const message = toOptionalStr(
        pickField(row, ["message", "Message"]),
        5000
      );
      if (!fullName || !phone || !message) continue;

      const statusRaw = toOptionalStr(pickField(row, ["status", "Status"]), 20);
      const status: InquiryStatus =
        statusRaw && VALID_INQUIRY_STATUSES.has(statusRaw as InquiryStatus)
          ? (statusRaw as InquiryStatus)
          : "pending";

      const payload: Database["public"]["Tables"]["inquiries"]["Insert"] = {
        full_name: fullName,
        phone,
        email: toOptionalStr(pickField(row, ["email", "Email"]), 254),
        practice_area: toOptionalStr(
          pickField(row, ["practice_area", "practiceArea"]),
          120
        ),
        message,
        status,
        internal_notes: toOptionalStr(
          pickField(row, ["internal_notes", "internalNotes"]),
          3000
        ),
        reviewed_by: adminUserId,
      };

      const idRaw = pickField(row, ["id"]);
      if (isUuid(idRaw)) {
        upsertInq.push({ ...payload, id: idRaw.trim() });
      } else {
        insertInq.push(payload);
      }
    }

    if (upsertInq.length > 0) {
      const { error } = await supabase
        .from("inquiries")
        .upsert(upsertInq, { onConflict: "id" });
      if (error) warnings.push(`Inquiries upsert error: ${error.message}`);
      else restored.inquiries += upsertInq.length;
    }

    if (insertInq.length > 0) {
      const { error } = await supabase.from("inquiries").insert(insertInq);
      if (error) warnings.push(`Inquiries insert error: ${error.message}`);
      else restored.inquiries += insertInq.length;
    }
  }

  // 4. Restore Legal Videos
  if (parsed.raw.legal_videos.length > 0) {
    const upsertVids: Database["public"]["Tables"]["legal_videos"]["Insert"][] =
      [];
    const insertVids: Database["public"]["Tables"]["legal_videos"]["Insert"][] =
      [];

    for (const row of parsed.raw.legal_videos) {
      const title = toOptionalStr(pickField(row, ["title", "Title"]), 240) ?? "";
      const ytUrl = toOptionalStr(
        pickField(row, ["youtube_url", "youtubeUrl"]),
        500
      );
      const rawYtId = toOptionalStr(
        pickField(row, ["youtube_video_id", "youtubeVideoId"]),
        20
      );
      const ytId =
        (rawYtId && isValidYouTubeId(rawYtId) ? rawYtId : null) ??
        (ytUrl ? extractYouTubeId(ytUrl) : null);

      const payload: Database["public"]["Tables"]["legal_videos"]["Insert"] = {
        title,
        youtube_url: ytUrl,
        youtube_video_id: ytId,
        video_url: toOptionalStr(
          pickField(row, ["video_url", "videoUrl"]),
          1000
        ),
        video_storage_path: toOptionalStr(
          pickField(row, ["video_storage_path", "videoStoragePath"]),
          500
        ),
        category: toOptionalStr(pickField(row, ["category", "Category"]), 120),
        description: toOptionalStr(
          pickField(row, ["description", "Description"]),
          3000
        ),
        is_published: toBool(
          pickField(row, ["is_published", "isPublished"]),
          true
        ),
        created_by: adminUserId,
      };

      const idRaw = pickField(row, ["id"]);
      if (isUuid(idRaw)) {
        upsertVids.push({ ...payload, id: idRaw.trim() });
      } else {
        insertVids.push(payload);
      }
    }

    if (upsertVids.length > 0) {
      const { error } = await supabase
        .from("legal_videos")
        .upsert(upsertVids, { onConflict: "id" });
      if (error) warnings.push(`Legal Videos upsert error: ${error.message}`);
      else restored.legalVideos += upsertVids.length;
    }

    if (insertVids.length > 0) {
      const { error } = await supabase.from("legal_videos").insert(insertVids);
      if (error) warnings.push(`Legal Videos insert error: ${error.message}`);
      else restored.legalVideos += insertVids.length;
    }
  }

  // 5. Restore Deleted Records Archive
  if (parsed.raw.deleted_records.length > 0) {
    const delUpsert: Database["public"]["Tables"]["deleted_records"]["Insert"][] =
      [];

    for (const row of parsed.raw.deleted_records) {
      const srcTableRaw = toOptionalStr(
        pickField(row, ["source_table", "sourceTable"]),
        40
      );
      if (
        !srcTableRaw ||
        !VALID_SOURCE_TABLES.has(srcTableRaw as DeletedRecordSourceTable)
      ) {
        continue;
      }

      const srcRecordId = toOptionalStr(
        pickField(row, ["source_record_id", "sourceRecordId"]),
        80
      );
      if (!srcRecordId) continue;

      let recordData: Record<string, unknown> = {};
      const rawData = pickField(row, ["record_data", "recordData"]);
      if (typeof rawData === "string") {
        try {
          const parsedObj = JSON.parse(rawData);
          if (typeof parsedObj === "object" && parsedObj !== null) {
            recordData = parsedObj as Record<string, unknown>;
          }
        } catch {
          recordData = {};
        }
      } else if (typeof rawData === "object" && rawData !== null) {
        recordData = rawData as Record<string, unknown>;
      }

      const serialRaw = pickField(row, ["serial_number", "serialNumber"]);
      const serialNum =
        serialRaw !== undefined && Number.isFinite(Number(serialRaw))
          ? Number(serialRaw)
          : null;

      const idRaw = pickField(row, ["id"]);
      delUpsert.push({
        ...(isUuid(idRaw) ? { id: idRaw.trim() } : {}),
        source_table: srcTableRaw as DeletedRecordSourceTable,
        source_record_id: srcRecordId,
        serial_number: serialNum,
        case_number: toOptionalStr(
          pickField(row, ["case_number", "caseNumber"]),
          120
        ),
        title: toOptionalStr(pickField(row, ["title", "Title"]), 300) ?? "",
        court_name: toOptionalStr(
          pickField(row, ["court_name", "courtName"]),
          160
        ),
        location: toOptionalStr(pickField(row, ["location", "Location"]), 500),
        record_data: recordData,
        deleted_by: adminUserId,
        deleted_by_email: toOptionalStr(
          pickField(row, ["deleted_by_email", "deletedByEmail"]),
          254
        ),
      });
    }

    if (delUpsert.length > 0) {
      const { error } = await supabase
        .from("deleted_records")
        .upsert(delUpsert, { onConflict: "id" });
      if (error) warnings.push(`Deleted Archive restore error: ${error.message}`);
      else restored.deletedRecords += delUpsert.length;
    }
  }

  // 6. Restore Site Settings (singleton row id = 'default')
  if (parsed.raw.site_settings.length > 0) {
    const first = parsed.raw.site_settings[0]!;
    const settingsPayload: Database["public"]["Tables"]["site_settings"]["Insert"] =
      {
        id: "default",
        firm_name:
          toOptionalStr(pickField(first, ["firm_name", "firmName"]), 140) ??
          undefined,
        tagline:
          toOptionalStr(pickField(first, ["tagline"]), 260) ?? undefined,
        phone: toOptionalStr(pickField(first, ["phone"]), 40) ?? undefined,
        whatsapp_number:
          toOptionalStr(
            pickField(first, ["whatsapp_number", "whatsappNumber"]),
            30
          ) ?? undefined,
        email: toOptionalStr(pickField(first, ["email"]), 254) ?? undefined,
        office_address:
          toOptionalStr(
            pickField(first, ["office_address", "officeAddress"]),
            400
          ) ?? undefined,
        office_hours:
          toOptionalStr(
            pickField(first, ["office_hours", "officeHours"]),
            160
          ) ?? undefined,
        google_maps_embed_url:
          toOptionalStr(
            pickField(first, ["google_maps_embed_url", "googleMapsEmbedUrl"]),
            500
          ) ?? undefined,
        linkedin_url:
          toOptionalStr(
            pickField(first, ["linkedin_url", "linkedinUrl"]),
            500
          ) ?? undefined,
        facebook_url:
          toOptionalStr(
            pickField(first, ["facebook_url", "facebookUrl"]),
            500
          ) ?? undefined,
        x_url: toOptionalStr(pickField(first, ["x_url", "xUrl"]), 500) ?? undefined,
        youtube_channel_url:
          toOptionalStr(
            pickField(first, ["youtube_channel_url", "youtubeChannelUrl"]),
            500
          ) ?? undefined,
        seo_default_title:
          toOptionalStr(
            pickField(first, ["seo_default_title", "seoDefaultTitle"]),
            160
          ) ?? undefined,
        seo_default_description:
          toOptionalStr(
            pickField(
              first,
              ["seo_default_description", "seoDefaultDescription"]
            ),
            320
          ) ?? undefined,
        verification_notice:
          toOptionalStr(
            pickField(first, ["verification_notice", "verificationNotice"]),
            400
          ) ?? undefined,
        updated_by: adminUserId,
      };

    const { error } = await supabase
      .from("site_settings")
      .upsert(settingsPayload, { onConflict: "id" });

    if (error) {
      warnings.push(`Site Settings restore error: ${error.message}`);
    } else {
      restored.siteSettings = 1;
    }
  }

  const totalRestored =
    restored.rlaCases +
    restored.trackedCases +
    restored.inquiries +
    restored.legalVideos +
    restored.deletedRecords +
    restored.siteSettings;

  return { restored, totalRestored, warnings };
}
