import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CourtCode, Database } from "@/types/database";
import type { CourtAdapterResult, ParsedCourtCaseData } from "./index";

type AppSupabaseClient = SupabaseClient<Database>;

const WORKER_HEARTBEAT_WINDOW_MS = 45_000;
const POLL_INTERVAL_MS = 350;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function isChambersSyncWorkerOnline(
  supabase: AppSupabaseClient
): Promise<boolean> {
  const cutoffIso = new Date(Date.now() - WORKER_HEARTBEAT_WINDOW_MS).toISOString();
  const { data, error } = await supabase
    .from("court_sync_workers")
    .select("worker_id, last_seen_at")
    .gte("last_seen_at", cutoffIso)
    .order("last_seen_at", { ascending: false })
    .limit(1);

  if (error || !data || data.length === 0) {
    return false;
  }
  return true;
}

export async function dispatchCourtSyncJob(
  supabase: AppSupabaseClient,
  params: {
    courtCode: CourtCode;
    caseNumber: string;
    caseYear: string;
    autoSave: boolean;
    requestedBy?: string | null;
    officialPortalUrl: string | null;
    timeoutMs?: number;
  }
): Promise<CourtAdapterResult | null> {
  const online = await isChambersSyncWorkerOnline(supabase);
  if (!online) {
    return null;
  }

  const { data: job, error: insertError } = await supabase
    .from("court_sync_jobs")
    .insert({
      court_code: params.courtCode,
      case_number: params.caseNumber,
      case_year: params.caseYear,
      auto_save: params.autoSave,
      status: "pending",
      requested_by: params.requestedBy ?? null,
    })
    .select("id")
    .single();

  if (insertError || !job) {
    console.warn("[CourtSyncQueue] Failed to enqueue sync job:", insertError?.message);
    return null;
  }

  const deadline = Date.now() + (params.timeoutMs ?? 8500);

  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);

    const { data: current, error: pollError } = await supabase
      .from("court_sync_jobs")
      .select("status, result_payload, error_message")
      .eq("id", job.id)
      .maybeSingle();

    if (pollError || !current) {
      continue;
    }

    if (current.status === "completed") {
      const payload = current.result_payload as {
        data?: ParsedCourtCaseData;
        officialPortalUrl?: string | null;
      } | null;

      if (payload?.data) {
        return {
          attempted: true,
          success: true,
          reason: "live_parsed",
          officialPortalUrl: payload.officialPortalUrl ?? params.officialPortalUrl,
          data: payload.data,
        };
      }

      return {
        attempted: true,
        success: false,
        reason: "case_not_found_in_html",
        officialPortalUrl: params.officialPortalUrl,
        data: null,
      };
    }

    if (current.status === "not_found") {
      const payload = current.result_payload as {
        reason?: CourtAdapterResult["reason"];
        officialPortalUrl?: string | null;
      } | null;

      return {
        attempted: true,
        success: false,
        reason: payload?.reason ?? "case_not_found_in_html",
        officialPortalUrl: payload?.officialPortalUrl ?? params.officialPortalUrl,
        data: null,
      };
    }

    if (current.status === "failed") {
      const payload = current.result_payload as {
        reason?: CourtAdapterResult["reason"];
      } | null;
      return {
        attempted: true,
        success: false,
        reason: payload?.reason ?? "http_error",
        officialPortalUrl: params.officialPortalUrl,
        data: null,
      };
    }
  }

  return {
    attempted: true,
    success: false,
    reason: "timeout",
    officialPortalUrl: params.officialPortalUrl,
    data: null,
  };
}
