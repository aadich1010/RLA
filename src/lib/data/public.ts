import "server-only";
import { unstable_noStore as noStore } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { mergeFirmConfig } from "@/config/site";
import type {
  LegalVideoRow,
  PaginatedResult,
  PastCaseRow,
  ResolvedFirmConfig,
  RlaCaseRow,
  SiteContentOverrideRow,
} from "@/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeRlaCaseToPastCase(row: RlaCaseRow): PastCaseRow {
  const combinedParties = [row.petitioner_name, row.respondent_name]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" V/s ");

  const resolvedTitle =
    row.case_title?.trim() ||
    combinedParties ||
    row.petitioner_vs_respondent?.trim() ||
    "";

  return {
    id: row.id,
    serial_number: row.serial_number,
    case_title: resolvedTitle,
    petitioner_name: row.petitioner_name ?? null,
    respondent_name: row.respondent_name ?? null,
    case_number: row.case_number ?? null,
    year: row.year?.trim() || row.case_year?.trim() || null,
    court_name: row.court_name ?? null,
    case_for: row.case_for ?? null,
    previous_hearing_date: row.previous_hearing_date ?? null,
    current_hearing_date: row.current_hearing_date ?? null,
    next_hearing_date: row.next_hearing_date ?? null,
    location: row.location ?? null,
    category: row.category ?? null,
    summary: row.summary ?? null,
    outcome: row.outcome ?? null,
    pdf_url: row.pdf_url ?? null,
    pdf_storage_path: row.pdf_storage_path ?? null,
    is_published: row.is_published,
    created_by: row.created_by ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function sortPublishedCases(items: PastCaseRow[]): PastCaseRow[] {
  return [...items].sort((a, b) => {
    const yearA = a.year?.trim() || "";
    const yearB = b.year?.trim() || "";
    if (yearA !== yearB) {
      if (!yearA) return 1;
      if (!yearB) return -1;
      return yearB.localeCompare(yearA);
    }
    return Date.parse(b.created_at) - Date.parse(a.created_at);
  });
}

async function fetchAllPublishedArchiveCases(): Promise<{
  items: PastCaseRow[];
  error: string | null;
}> {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return { items: [], error: null };
  }

  const [pastRes, rlaRes] = await Promise.all([
    supabase
      .from("past_cases")
      .select("*")
      .eq("is_published", true)
      .order("year", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("rla_cases")
      .select("*")
      .eq("is_published", true)
      .order("year", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  if (pastRes.error && rlaRes.error) {
    return {
      items: [],
      error: "Unable to load published cases at this time.",
    };
  }

  const mergedById = new Map<string, PastCaseRow>();
  for (const row of pastRes.data ?? []) {
    mergedById.set(row.id, row);
  }
  for (const row of rlaRes.data ?? []) {
    if (!mergedById.has(row.id)) {
      mergedById.set(row.id, normalizeRlaCaseToPastCase(row));
    }
  }

  return {
    items: sortPublishedCases(Array.from(mergedById.values())),
    error: null,
  };
}

export async function getPublicFirmConfig(): Promise<ResolvedFirmConfig> {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return mergeFirmConfig(null);
  }

  try {
    const { data } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    return mergeFirmConfig(data);
  } catch {
    return mergeFirmConfig(null);
  }
}

export async function getPublicContentOverrides(): Promise<
  SiteContentOverrideRow[]
> {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("site_content_overrides")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(2000);

    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function getFeaturedCases(limit = 3): Promise<PastCaseRow[]> {
  try {
    const { items } = await fetchAllPublishedArchiveCases();
    return items.slice(0, limit);
  } catch {
    return [];
  }
}

export async function getLatestLegalVideos(limit = 3): Promise<LegalVideoRow[]> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("legal_videos")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export interface CaseFilterParams {
  search?: string;
  court?: string;
  category?: string;
  year?: string;
  page?: number;
  pageSize?: number;
}

export async function getPublishedCases(
  params: CaseFilterParams = {}
): Promise<{
  result: PaginatedResult<PastCaseRow>;
  facets: { courts: string[]; categories: string[]; years: string[] };
  error: string | null;
}> {
  noStore();
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(24, Math.max(1, Number(params.pageSize) || 9));
  const emptyResult: PaginatedResult<PastCaseRow> = {
    items: [],
    total: 0,
    page,
    pageSize,
    totalPages: 0,
  };

  try {
    const { items: allPublished, error } = await fetchAllPublishedArchiveCases();

    if (error) {
      return {
        result: emptyResult,
        facets: { courts: [], categories: [], years: [] },
        error,
      };
    }

    const courts = Array.from(
      new Set(allPublished.map((r) => r.court_name?.trim()).filter(Boolean) as string[])
    ).sort((a, b) => a.localeCompare(b));

    const categories = Array.from(
      new Set(allPublished.map((r) => r.category?.trim()).filter(Boolean) as string[])
    ).sort((a, b) => a.localeCompare(b));

    const years = Array.from(
      new Set(allPublished.map((r) => r.year?.trim()).filter(Boolean) as string[])
    ).sort((a, b) => b.localeCompare(a));

    const searchTerm = params.search?.trim().toLowerCase() ?? "";
    const courtFilter = params.court?.trim().toLowerCase() ?? "";
    const categoryFilter = params.category?.trim().toLowerCase() ?? "";
    const yearFilter = params.year?.trim() ?? "";

    const filtered = allPublished.filter((item) => {
      if (courtFilter && (item.court_name?.trim().toLowerCase() ?? "") !== courtFilter) {
        return false;
      }
      if (
        categoryFilter &&
        (item.category?.trim().toLowerCase() ?? "") !== categoryFilter
      ) {
        return false;
      }
      if (yearFilter && (item.year?.trim() ?? "") !== yearFilter) {
        return false;
      }
      if (searchTerm) {
        const haystack = [
          item.case_title,
          item.petitioner_name,
          item.respondent_name,
          item.case_number,
          item.court_name,
          item.location,
          item.category,
          item.case_for,
          item.summary,
          item.outcome,
          item.year,
          String(item.serial_number ?? ""),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(searchTerm)) {
          return false;
        }
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const safePage = totalPages > 0 ? Math.min(page, totalPages) : 1;
    const from = (safePage - 1) * pageSize;
    const pagedItems = filtered.slice(from, from + pageSize);

    return {
      result: {
        items: pagedItems,
        total,
        page: safePage,
        pageSize,
        totalPages,
      },
      facets: { courts, categories, years },
      error: null,
    };
  } catch {
    return {
      result: emptyResult,
      facets: { courts: [], categories: [], years: [] },
      error: "Unable to connect to the case archive right now.",
    };
  }
}

export async function getPublishedCaseById(id: string): Promise<PastCaseRow | null> {
  if (!UUID_REGEX.test(id)) return null;
  const supabase = createSupabasePublicClient();
  if (!supabase) return null;

  try {
    const { data: pastRow } = await supabase
      .from("past_cases")
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();

    if (pastRow) {
      return pastRow;
    }

    const { data: rlaRow } = await supabase
      .from("rla_cases")
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();

    return rlaRow ? normalizeRlaCaseToPastCase(rlaRow) : null;
  } catch {
    return null;
  }
}

export async function getAllPublishedCaseIds(): Promise<
  Array<{ id: string; updated_at: string }>
> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  try {
    const [pastRes, rlaRes] = await Promise.all([
      supabase
        .from("past_cases")
        .select("id, updated_at")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .limit(500),
      supabase
        .from("rla_cases")
        .select("id, updated_at")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .limit(500),
    ]);

    const seen = new Set<string>();
    const combined: Array<{ id: string; updated_at: string }> = [];

    for (const row of [...(pastRes.data ?? []), ...(rlaRes.data ?? [])]) {
      if (!seen.has(row.id)) {
        seen.add(row.id);
        combined.push(row);
      }
    }

    return combined;
  } catch {
    return [];
  }
}

export interface VideoFilterParams {
  search?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}

export async function getPublishedVideos(
  params: VideoFilterParams = {}
): Promise<{
  result: PaginatedResult<LegalVideoRow>;
  categories: string[];
  error: string | null;
}> {
  noStore();
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = Math.min(24, Math.max(1, Number(params.pageSize) || 9));
  const emptyResult: PaginatedResult<LegalVideoRow> = {
    items: [],
    total: 0,
    page,
    pageSize,
    totalPages: 0,
  };

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return { result: emptyResult, categories: [], error: null };
  }

  try {
    let query = supabase
      .from("legal_videos")
      .select("*", { count: "exact" })
      .eq("is_published", true);

    const searchTerm = params.search?.trim();
    if (searchTerm) {
      const escaped = searchTerm.replace(/[%_,]/g, "");
      if (escaped) {
        query = query.or(
          `title.ilike.%${escaped}%,description.ilike.%${escaped}%,category.ilike.%${escaped}%`
        );
      }
    }

    if (params.category?.trim()) {
      query = query.eq("category", params.category.trim());
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const [{ data, count, error }, { data: categoryRows }] = await Promise.all([
      query.order("created_at", { ascending: false }).range(from, to),
      supabase
        .from("legal_videos")
        .select("category")
        .eq("is_published", true),
    ]);

    if (error) {
      return {
        result: emptyResult,
        categories: [],
        error: "Unable to load legal videos at this time.",
      };
    }

    const total = count ?? 0;
    const categories = Array.from(
      new Set((categoryRows ?? []).map((r) => r.category).filter(Boolean) as string[])
    ).sort();

    return {
      result: {
        items: data ?? [],
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
      categories,
      error: null,
    };
  } catch {
    return {
      result: emptyResult,
      categories: [],
      error: "Unable to connect to the legal media library right now.",
    };
  }
}
