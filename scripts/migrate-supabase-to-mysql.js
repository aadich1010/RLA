#!/usr/bin/env node
/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — ONE-TIME SUPABASE -> MYSQL DATA MIGRATION SCRIPT
 * ============================================================================
 * Fetches all live records from every existing Supabase PostgreSQL table using
 * NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from `.env.local` or `.env`,
 * and exports clean, phpMyAdmin-ready MySQL INSERT statements into:
 *
 *     ./supabase_data_backup.sql
 *
 * Usage:
 *   node scripts/migrate-supabase-to-mysql.js
 *   (or: npm run migrate:supabase)
 *
 * Zero external dependencies — uses Node 18+ native fetch().
 * ============================================================================
 */

import fs from "node:fs";
import path from "node:path";

const OUTPUT_FILE = path.resolve(process.cwd(), "supabase_data_backup.sql");

// Pre-computed PHP PASSWORD_BCRYPT (cost 12) hashes matching DEPLOYMENT_GUIDE.md:
//   Counsel Portal Admin password  : 11421711 (username: superadmin)
//   DevOps Live Editor password    : 36921122 (username: superadmin)
const DEFAULT_ADMIN_PASSWORD_HASH =
  "$2y$12$ffuiwzOy4bvCXFiFI0H2uuPu4Ha/TanNO3C2KFFhGrazjVMCqFgZS";
const DEFAULT_MEMBER_PASSWORD_HASH =
  "$2y$12$WekeczGjFnGAKcw2qSyfQO9RTM.7sLZzcfBHpCmLLV3FHU6tIB2KK";

const PAGE_SIZE = 500;

/**
 * Loads key=value pairs from .env.local and .env without overriding already-set env vars.
 */
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function isPlaceholder(val) {
  if (!val) return true;
  const trimmed = val.trim();
  return (
    trimmed.length === 0 ||
    trimmed.includes("your-project-ref.supabase.co") ||
    trimmed.includes("your-supabase-")
  );
}

/**
 * Converts ISO-8601 PostgreSQL TIMESTAMPTZ strings to MySQL DATETIME ('YYYY-MM-DD HH:MM:SS').
 */
function toMysqlDateTime(value) {
  if (value === null || value === undefined || value === "") return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
    d.getUTCHours()
  )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/**
 * Converts date strings to MySQL DATE ('YYYY-MM-DD') or null.
 */
function toMysqlDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const str = String(value).trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : null;
}

/**
 * Escapes any JavaScript primitive/object into a safe MySQL SQL literal.
 */
function sqlLiteral(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "NULL";
  }
  const str = typeof value === "object" ? JSON.stringify(value) : String(value);
  const escaped = str
    .replace(/\\/g, "\\\\")
    .replace(/\u0000/g, "\\0")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\u001a/g, "\\Z")
    .replace(/'/g, "\\'");
  return `'${escaped}'`;
}

/**
 * Signs in via official Supabase Auth (GoTrue password grant) when a service
 * role key is not configured locally, returning a valid admin access_token.
 */
async function authenticateWithAdminCredentials(supabaseUrl, anonKey, email, password) {
  const endpoint = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/token?grant_type=password`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(
      `Supabase admin sign-in failed (${res.status}): ${data.error_description || data.msg || data.error || "Unknown auth error"}`
    );
  }
  return data.access_token;
}

/**
 * Fetches all rows from a Supabase PostgREST table with automatic pagination.
 */
async function fetchAllRows(supabaseUrl, apiKey, bearerToken, tableName, orderBy = "created_at") {
  const rows = [];
  let offset = 0;

  while (true) {
    const endpoint = new URL(`${supabaseUrl.replace(/\/+$/, "")}/rest/v1/${tableName}`);
    endpoint.searchParams.set("select", "*");
    if (orderBy) {
      endpoint.searchParams.set("order", `${orderBy}.asc`);
    }

    const res = await fetch(endpoint.toString(), {
      method: "GET",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${bearerToken}`,
        Accept: "application/json",
        Range: `${offset}-${offset + PAGE_SIZE - 1}`,
        Prefer: "count=exact",
      },
    });

    if (res.status === 404 || res.status === 400) {
      const errText = await res.text();
      // Gracefully skip optional/legacy tables if absent in a specific deployment
      if (errText.includes("does not exist") || errText.includes("PGRST205")) {
        console.warn(`[SKIP] Table "${tableName}" does not exist in Supabase.`);
        return [];
      }
      throw new Error(`Supabase query failed on "${tableName}" (${res.status}): ${errText}`);
    }

    if (!res.ok && res.status !== 206) {
      const errText = await res.text();
      throw new Error(`Supabase query failed on "${tableName}" (${res.status}): ${errText}`);
    }

    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }

    rows.push(...batch);
    if (batch.length < PAGE_SIZE) {
      break;
    }
    offset += PAGE_SIZE;
  }

  return rows;
}

/**
 * Table definitions in strict foreign-key insertion order, mapping exact Supabase
 * columns to our Hostinger MySQL `database.sql` schema.
 */
const TABLES = [
  {
    name: "admin_users",
    orderBy: "created_at",
    columns: [
      "id",
      "user_id",
      "email",
      "password_hash",
      "full_name",
      "role",
      "is_active",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id,
      user_id: row.user_id,
      email: row.email,
      password_hash: DEFAULT_ADMIN_PASSWORD_HASH,
      full_name: row.full_name ?? "Administrator",
      role: row.role ?? "admin",
      is_active: row.is_active !== false,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "member_users",
    orderBy: "created_at",
    columns: [
      "id",
      "user_id",
      "email",
      "password_hash",
      "full_name",
      "is_active",
      "created_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id,
      user_id: row.user_id,
      email: row.email,
      password_hash: DEFAULT_MEMBER_PASSWORD_HASH,
      full_name: row.full_name ?? "Member Editor",
      is_active: row.is_active !== false,
      created_by: row.created_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "site_settings",
    orderBy: "id",
    columns: [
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
      "updated_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id ?? "default",
      firm_name: row.firm_name ?? "Rehmat Law Associates",
      tagline: row.tagline ?? "",
      phone: row.phone ?? "",
      whatsapp_number: row.whatsapp_number ?? "",
      email: row.email ?? "",
      office_address: row.office_address ?? "",
      office_hours: row.office_hours ?? "",
      google_maps_embed_url: row.google_maps_embed_url ?? "",
      linkedin_url: row.linkedin_url ?? "",
      facebook_url: row.facebook_url ?? "",
      x_url: row.x_url ?? "",
      youtube_channel_url: row.youtube_channel_url ?? "",
      seo_default_title: row.seo_default_title ?? "",
      seo_default_description: row.seo_default_description ?? "",
      verification_notice: row.verification_notice ?? "",
      updated_by: row.updated_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "inquiries",
    orderBy: "created_at",
    columns: [
      "id",
      "full_name",
      "phone",
      "email",
      "practice_area",
      "message",
      "status",
      "internal_notes",
      "reviewed_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id,
      full_name: row.full_name,
      phone: row.phone,
      email: row.email ?? null,
      practice_area: row.practice_area ?? null,
      message: row.message ?? "",
      status: row.status ?? "pending",
      internal_notes: row.internal_notes ?? null,
      reviewed_by: row.reviewed_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "rla_cases",
    orderBy: "serial_number",
    columns: [
      "id",
      "serial_number",
      "court_code",
      "court_name",
      "case_number",
      "case_year",
      "year",
      "case_title",
      "petitioner_name",
      "respondent_name",
      "petitioner_bold",
      "respondent_bold",
      "petitioner_vs_respondent",
      "referred_by_name",
      "referred_by_phone",
      "location",
      "previous_hearing_date",
      "previous_hearing_dates",
      "current_hearing_date",
      "next_hearing_date",
      "case_for",
      "category",
      "summary",
      "outcome",
      "pdf_url",
      "pdf_storage_path",
      "is_published",
      "bench_judge",
      "case_status",
      "source_type",
      "source_portal_url",
      "clerk_notes",
      "last_synced_at",
      "created_by",
      "updated_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => {
      const prevDates = Array.isArray(row.previous_hearing_dates)
        ? row.previous_hearing_dates
        : row.previous_hearing_date
          ? [toMysqlDate(row.previous_hearing_date)].filter(Boolean)
          : [];

      return {
        id: row.id,
        serial_number: Number(row.serial_number) || null,
        court_code: row.court_code ?? null,
        court_name: row.court_name ?? null,
        case_number: row.case_number ?? null,
        case_year: row.case_year ?? null,
        year: row.year ?? null,
        case_title: row.case_title ?? "",
        petitioner_name: row.petitioner_name ?? null,
        respondent_name: row.respondent_name ?? null,
        petitioner_bold: Boolean(row.petitioner_bold),
        respondent_bold: Boolean(row.respondent_bold),
        petitioner_vs_respondent: row.petitioner_vs_respondent ?? null,
        referred_by_name: row.referred_by_name ?? null,
        referred_by_phone: row.referred_by_phone ?? null,
        location: row.location ?? null,
        previous_hearing_date: toMysqlDate(row.previous_hearing_date),
        previous_hearing_dates: JSON.stringify(prevDates),
        current_hearing_date: toMysqlDate(row.current_hearing_date),
        next_hearing_date: toMysqlDate(row.next_hearing_date),
        case_for: row.case_for ?? null,
        category: row.category ?? null,
        summary: row.summary ?? null,
        outcome: row.outcome ?? null,
        pdf_url: row.pdf_url ?? null,
        pdf_storage_path: row.pdf_storage_path ?? null,
        is_published: row.is_published !== false,
        bench_judge: row.bench_judge ?? null,
        case_status: row.case_status ?? null,
        source_type: row.source_type ?? "manual",
        source_portal_url: row.source_portal_url ?? null,
        clerk_notes: row.clerk_notes ?? null,
        last_synced_at: toMysqlDateTime(row.last_synced_at),
        created_by: row.created_by ?? null,
        updated_by: row.updated_by ?? null,
        created_at: toMysqlDateTime(row.created_at),
        updated_at: toMysqlDateTime(row.updated_at),
      };
    },
  },
  {
    name: "tracked_cases",
    orderBy: "created_at",
    columns: [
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
      "updated_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id,
      court_code: row.court_code ?? "LHC",
      court_name: row.court_name ?? "Lahore High Court",
      case_number: row.case_number,
      case_year: row.case_year,
      case_title: row.case_title ?? null,
      petitioner_vs_respondent: row.petitioner_vs_respondent ?? null,
      next_hearing_date: row.next_hearing_date ?? null,
      bench_judge: row.bench_judge ?? null,
      case_status: row.case_status ?? null,
      source_type: row.source_type ?? "manual",
      source_portal_url: row.source_portal_url ?? null,
      clerk_notes: row.clerk_notes ?? null,
      last_synced_at: toMysqlDateTime(row.last_synced_at),
      updated_by: row.updated_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "legal_videos",
    orderBy: "created_at",
    columns: [
      "id",
      "title",
      "youtube_url",
      "youtube_video_id",
      "video_url",
      "video_storage_path",
      "category",
      "description",
      "is_published",
      "created_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id,
      title: row.title ?? "",
      youtube_url: row.youtube_url ?? null,
      youtube_video_id: row.youtube_video_id ?? null,
      video_url: row.video_url ?? null,
      video_storage_path: row.video_storage_path ?? null,
      category: row.category ?? null,
      description: row.description ?? null,
      is_published: row.is_published !== false,
      created_by: row.created_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "deleted_records",
    orderBy: "deleted_at",
    columns: [
      "id",
      "source_table",
      "source_record_id",
      "serial_number",
      "case_number",
      "title",
      "court_name",
      "location",
      "record_data",
      "deleted_by",
      "deleted_by_email",
      "deleted_at",
    ],
    transform: (row) => ({
      id: row.id,
      source_table: row.source_table,
      source_record_id: row.source_record_id,
      serial_number: row.serial_number ?? null,
      case_number: row.case_number ?? null,
      title: row.title ?? "",
      court_name: row.court_name ?? null,
      location: row.location ?? null,
      record_data:
        typeof row.record_data === "string"
          ? row.record_data
          : JSON.stringify(row.record_data ?? {}),
      deleted_by: row.deleted_by ?? null,
      deleted_by_email: row.deleted_by_email ?? null,
      deleted_at: toMysqlDateTime(row.deleted_at),
    }),
  },
  {
    name: "site_content_overrides",
    orderBy: "created_at",
    columns: [
      "id",
      "page_path",
      "block_key",
      "tag_name",
      "original_text",
      "edited_text",
      "updated_by",
      "created_at",
      "updated_at",
    ],
    transform: (row) => ({
      id: row.id,
      page_path: row.page_path,
      block_key: row.block_key,
      tag_name: row.tag_name ?? "text",
      original_text: row.original_text ?? "",
      edited_text: row.edited_text ?? "",
      updated_by: row.updated_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "court_sync_workers",
    orderBy: "created_at",
    columns: ["worker_id", "label", "last_seen_at", "metadata", "created_at", "updated_at"],
    transform: (row) => ({
      worker_id: row.worker_id,
      label: row.label ?? "Lahore Chambers Sync Worker",
      last_seen_at: toMysqlDateTime(row.last_seen_at),
      metadata:
        typeof row.metadata === "string"
          ? row.metadata
          : JSON.stringify(row.metadata ?? {}),
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
    }),
  },
  {
    name: "court_sync_jobs",
    orderBy: "created_at",
    columns: [
      "id",
      "court_code",
      "case_number",
      "case_year",
      "auto_save",
      "status",
      "result_payload",
      "error_message",
      "requested_by",
      "created_at",
      "updated_at",
      "completed_at",
    ],
    transform: (row) => ({
      id: row.id,
      court_code: row.court_code,
      case_number: row.case_number,
      case_year: row.case_year,
      auto_save: row.auto_save !== false,
      status: row.status ?? "pending",
      result_payload:
        row.result_payload === null || row.result_payload === undefined
          ? null
          : typeof row.result_payload === "string"
            ? row.result_payload
            : JSON.stringify(row.result_payload),
      error_message: row.error_message ?? null,
      requested_by: row.requested_by ?? null,
      created_at: toMysqlDateTime(row.created_at),
      updated_at: toMysqlDateTime(row.updated_at),
      completed_at: toMysqlDateTime(row.completed_at),
    }),
  },
];

function buildUpsertStatement(tableName, columns, rowObj) {
  const colList = columns.map((c) => `\`${c}\``).join(", ");
  const valList = columns.map((c) => sqlLiteral(rowObj[c])).join(", ");
  const updateCols = columns
    .filter((c) => c !== "id" && c !== "worker_id")
    .map((c) => `\`${c}\` = VALUES(\`${c}\`)`)
    .join(", ");

  return `INSERT INTO \`${tableName}\` (${colList}) VALUES (${valList}) ON DUPLICATE KEY UPDATE ${updateCols};`;
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, ".env.local"));
  loadEnvFile(path.join(rootDir, ".env"));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const adminEmail = process.env.SUPABASE_ADMIN_EMAIL || process.env.COURT_SYNC_ADMIN_EMAIL;
  const adminPassword = process.env.SUPABASE_ADMIN_PASSWORD || process.env.COURT_SYNC_ADMIN_PASSWORD;

  if (isPlaceholder(supabaseUrl)) {
    console.error(
      "[ERROR] Missing NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) in .env.local / .env."
    );
    process.exit(1);
  }

  let apiKey = "";
  let bearerToken = "";
  let authMode = "";

  if (!isPlaceholder(serviceKey)) {
    apiKey = serviceKey;
    bearerToken = serviceKey;
    authMode = "Service Role Key";
  } else if (!isPlaceholder(anonKey) && adminEmail && adminPassword) {
    console.log("  Authenticating via Supabase Admin credentials from .env.local...");
    apiKey = anonKey;
    bearerToken = await authenticateWithAdminCredentials(
      supabaseUrl,
      anonKey,
      adminEmail,
      adminPassword
    );
    authMode = "Authenticated Admin Session";
  } else {
    console.error(
      "[ERROR] Provide either SUPABASE_SERVICE_ROLE_KEY or (NEXT_PUBLIC_SUPABASE_ANON_KEY + COURT_SYNC_ADMIN_EMAIL + COURT_SYNC_ADMIN_PASSWORD) in .env.local / .env."
    );
    process.exit(1);
  }

  console.log("==================================================================");
  console.log("  REHMAT LAW ASSOCIATES — SUPABASE TO MYSQL DATA EXPORT");
  console.log("==================================================================");
  console.log(`  Source Supabase : ${supabaseUrl}`);
  console.log(`  Auth Mode       : ${authMode}`);
  console.log(`  Output SQL File : ${OUTPUT_FILE}\n`);

  const lines = [];
  const exportedAt = new Date().toISOString();

  lines.push("-- ============================================================================");
  lines.push("-- REHMAT LAW ASSOCIATES — SUPABASE LIVE DATA EXPORT FOR MYSQL / MARIADB");
  lines.push(`-- Exported At : ${exportedAt}`);
  lines.push("-- Import AFTER database.sql inside Hostinger phpMyAdmin.");
  lines.push("-- NOTE: Imported admin_users & member_users accounts receive the documented");
  lines.push("--       fallback bcrypt passwords from DEPLOYMENT_GUIDE.md — change them");
  lines.push("--       immediately after first login to the Counsel Portal.");
  lines.push("-- ============================================================================");
  lines.push("");
  lines.push("SET NAMES utf8mb4;");
  lines.push("SET time_zone = '+00:00';");
  lines.push("SET FOREIGN_KEY_CHECKS = 0;");
  lines.push("START TRANSACTION;");
  lines.push("");

  let grandTotal = 0;
  let maxRlaSerial = 0;

  for (const table of TABLES) {
    process.stdout.write(`  Exporting public.${table.name}... `);
    const rows = await fetchAllRows(supabaseUrl, apiKey, bearerToken, table.name, table.orderBy);
    console.log(`${rows.length} record(s)`);

    lines.push(`-- ----------------------------------------------------------------------------`);
    lines.push(`-- Table: ${table.name} (${rows.length} rows)`);
    lines.push(`-- ----------------------------------------------------------------------------`);

    if (rows.length === 0) {
      lines.push(`-- (No rows present in Supabase public.${table.name})`);
      lines.push("");
      continue;
    }

    for (const rawRow of rows) {
      const mapped = table.transform(rawRow);
      if (table.name === "rla_cases" && mapped.serial_number && mapped.serial_number > maxRlaSerial) {
        maxRlaSerial = mapped.serial_number;
      }
      lines.push(buildUpsertStatement(table.name, table.columns, mapped));
      grandTotal += 1;
    }
    lines.push("");
  }

  if (maxRlaSerial > 0) {
    lines.push(`-- Advance rla_cases AUTO_INCREMENT beyond max imported serial_number`);
    lines.push(`ALTER TABLE \`rla_cases\` AUTO_INCREMENT = ${maxRlaSerial + 1};`);
    lines.push("");
  }

  lines.push("COMMIT;");
  lines.push("SET FOREIGN_KEY_CHECKS = 1;");
  lines.push("");

  fs.writeFileSync(OUTPUT_FILE, lines.join("\n"), "utf8");

  console.log("\n==================================================================");
  console.log(`  SUCCESS: Exported ${grandTotal} total record(s) to supabase_data_backup.sql`);
  console.log("  Next step: Import database.sql, then supabase_data_backup.sql");
  console.log("             into Hostinger phpMyAdmin (see DEPLOYMENT_GUIDE.md).");
  console.log("==================================================================\n");
}

main().catch((err) => {
  console.error("\n[EXPORT FAILED]", err instanceof Error ? err.message : err);
  process.exit(1);
});
