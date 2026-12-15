import "server-only";
import { format, subDays } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminApi } from "@/lib/auth/admin";
import {
  getCourtCodeByName,
  getLinkedCourtCodes,
  getLinkedCourtNames,
  isValidCourtCode,
} from "@/config/courts";
import type {
  DashboardMetrics,
  DeletedRecordRow,
  DeletedRecordSourceTable,
  InquiryRow,
  InquiryStatus,
  LegalVideoRow,
  PaginatedResult,
  PastCaseRow,
  RlaCaseRow,
  SiteSettingsRow,
  TrackedCaseRow,
} from "@/types";

export async function getAdminDashboardMetrics(): Promise<DashboardMetrics> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase server client is unavailable.");
  }

  const thirtyDaysAgo = subDays(new Date(), 13).toISOString();

  const [
    totalInqRes,
    pendingInqRes,
    totalRlaCasesRes,
    publishedCasesRes,
    trackedCasesRes,
    publishedVideosRes,
    recentInqRes,
    recentTrackedRes,
    trendInqRes,
  ] = await Promise.all([
    supabase.from("inquiries").select("id", { count: "exact", head: true }),
    supabase
      .from("inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("rla_cases").select("id", { count: "exact", head: true }),
    supabase
      .from("past_cases")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("tracked_cases").select("id", { count: "exact", head: true }),
    supabase
      .from("legal_videos")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase
      .from("inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("tracked_cases")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("inquiries")
      .select("created_at")
      .gte("created_at", thirtyDaysAgo),
  ]);

  // Build continuous 14-day inquiry activity trend from real database timestamps
  const countsByDate = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    const dayKey = format(subDays(new Date(), i), "yyyy-MM-dd");
    countsByDate.set(dayKey, 0);
  }

  for (const row of trendInqRes.data ?? []) {
    const key = row.created_at.slice(0, 10);
    if (countsByDate.has(key)) {
      countsByDate.set(key, (countsByDate.get(key) ?? 0) + 1);
    }
  }

  const inquiryTrend = Array.from(countsByDate.entries()).map(([date, count]) => ({
    date,
    label: format(new Date(`${date}T00:00:00`), "dd MMM"),
    count,
  }));

  return {
    totalInquiries: totalInqRes.count ?? 0,
    pendingInquiries: pendingInqRes.count ?? 0,
    totalRlaCases: totalRlaCasesRes.count ?? 0,
    publishedCases: publishedCasesRes.count ?? 0,
    activeTrackedCases: trackedCasesRes.count ?? 0,
    publishedVideos: publishedVideosRes.count ?? 0,
    inquiryTrend,
    recentInquiries: recentInqRes.data ?? [],
    recentTrackedCases: recentTrackedRes.data ?? [],
  };
}

export async function getAdminInquiries(params: {
  search?: string;
  status?: InquiryStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<InquiryRow>> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize || 10));

  let query = supabase.from("inquiries").select("*", { count: "exact" });

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }

  const search = params.search?.trim().replace(/[%_,]/g, "");
  if (search) {
    query = query.or(
      `full_name.ilike.%${search}%,phone.ilike.%${search}%,email.ilike.%${search}%,practice_area.ilike.%${search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  const total = count ?? 0;
  return {
    items: data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getAdminCases(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PastCaseRow>> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize || 10));

  let query = supabase.from("past_cases").select("*", { count: "exact" });

  const search = params.search?.trim().replace(/[%_,]/g, "");
  if (search) {
    query = query.or(
      `case_title.ilike.%${search}%,case_number.ilike.%${search}%,court_name.ilike.%${search}%,category.ilike.%${search}%,case_for.ilike.%${search}%,location.ilike.%${search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query
    .order("serial_number", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  return {
    items: data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getNextPastCaseSerialNumber(): Promise<number> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return 1;

  const { data } = await supabase
    .from("past_cases")
    .select("serial_number")
    .order("serial_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data?.serial_number ?? 0) + 1;
}

export async function getAdminTrackedCases(params: {
  search?: string;
  court?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<TrackedCaseRow>> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize || 10));

  let query = supabase.from("tracked_cases").select("*", { count: "exact" });

  if (params.court && params.court !== "all" && isValidCourtCode(params.court)) {
    const linkedCodes = getLinkedCourtCodes(params.court);
    query =
      linkedCodes.length > 1
        ? query.in("court_code", linkedCodes)
        : query.eq("court_code", linkedCodes[0]!);
  }

  const rawSearch = params.search?.trim().replace(/[%_,]/g, "");
  if (rawSearch) {
    // Also support combined queries like "62386/26" or "12470/2021" against split case_number + case_year
    const slashMatch = rawSearch.match(/^(.+?)\s*\/\s*(\d{2}|\d{4})$/);
    if (slashMatch && slashMatch[1]) {
      const baseNum = slashMatch[1].trim();
      query = query.or(
        `case_number.ilike.%${rawSearch}%,case_number.ilike.%${baseNum}%,case_title.ilike.%${rawSearch}%,petitioner_vs_respondent.ilike.%${rawSearch}%,bench_judge.ilike.%${rawSearch}%`
      );
    } else {
      query = query.or(
        `case_number.ilike.%${rawSearch}%,case_title.ilike.%${rawSearch}%,petitioner_vs_respondent.ilike.%${rawSearch}%,bench_judge.ilike.%${rawSearch}%`
      );
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query
    .order("updated_at", { ascending: false })
    .range(from, to);

  const total = count ?? 0;
  return {
    items: data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getAdminRlaCases(params: {
  search?: string;
  date?: string;
  court?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<RlaCaseRow>> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize || 50));

  let query = supabase.from("rla_cases").select("*", { count: "exact" });

  const search = params.search?.trim().replace(/[%_,]/g, "");
  if (search) {
    query = query.or(
      `case_number.ilike.%${search}%,case_title.ilike.%${search}%,petitioner_name.ilike.%${search}%,respondent_name.ilike.%${search}%`
    );
  }

  const dateFilter = params.date?.trim();
  if (dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
    query = query.or(
      `previous_hearing_date.eq.${dateFilter},current_hearing_date.eq.${dateFilter},next_hearing_date.eq.${dateFilter}`
    );
  }

  const courtFilter = params.court?.trim().replace(/[%_]/g, "");
  if (courtFilter) {
    const matchedCode = getCourtCodeByName(courtFilter);
    if (matchedCode === "DSC_LHR") {
      query = query.in("court_name", getLinkedCourtNames("DSC_LHR"));
    } else {
      query = query.ilike("court_name", courtFilter);
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query
    .order("serial_number", { ascending: true })
    .range(from, to);

  const total = count ?? 0;
  return {
    items: data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getNextRlaCaseSerialNumber(): Promise<number> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return 1;

  const { data } = await supabase
    .from("rla_cases")
    .select("serial_number")
    .order("serial_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data?.serial_number ?? 0) + 1;
}

export async function getAdminVideos(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<LegalVideoRow>> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize || 10));

  let query = supabase.from("legal_videos").select("*", { count: "exact" });

  const search = params.search?.trim().replace(/[%_,]/g, "");
  if (search) {
    query = query.or(
      `title.ilike.%${search}%,category.ilike.%${search}%,youtube_video_id.ilike.%${search}%`
    );
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  const total = count ?? 0;
  return {
    items: data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getAdminSiteSettings(): Promise<SiteSettingsRow | null> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const { data } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  return data ?? null;
}

export async function getAdminDeletedRecords(params: {
  source?: DeletedRecordSourceTable | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<DeletedRecordRow>> {
  await requireAdminApi();
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable.");

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize || 20));

  let query = supabase
    .from("deleted_records")
    .select("*", { count: "exact" });

  if (params.source && params.source !== "all") {
    query = query.eq("source_table", params.source);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count } = await query
    .order("deleted_at", { ascending: false })
    .range(from, to);

  const total = count ?? 0;
  return {
    items: data ?? [],
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}
