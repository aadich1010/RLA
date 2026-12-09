import "server-only";
import { unstable_noStore as noStore } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { mergeFirmConfig } from "@/config/site";
import type {
  LegalVideoRow,
  PaginatedResult,
  PastCaseRow,
  ResolvedFirmConfig,
} from "@/types";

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

export async function getFeaturedCases(limit = 3): Promise<PastCaseRow[]> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("past_cases")
      .select("*")
      .eq("is_published", true)
      .order("year", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data;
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

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return {
      result: emptyResult,
      facets: { courts: [], categories: [], years: [] },
      error: null,
    };
  }

  try {
    let query = supabase
      .from("past_cases")
      .select("*", { count: "exact" })
      .eq("is_published", true);

    const searchTerm = params.search?.trim();
    if (searchTerm) {
      const escaped = searchTerm.replace(/[%_,]/g, "");
      if (escaped) {
        query = query.or(
          `case_title.ilike.%${escaped}%,case_number.ilike.%${escaped}%,summary.ilike.%${escaped}%`
        );
      }
    }

    if (params.court?.trim()) {
      query = query.eq("court_name", params.court.trim());
    }
    if (params.category?.trim()) {
      query = query.eq("category", params.category.trim());
    }
    if (params.year?.trim()) {
      query = query.eq("year", params.year.trim());
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const [{ data, count, error }, { data: facetRows }] = await Promise.all([
      query
        .order("year", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .range(from, to),
      supabase
        .from("past_cases")
        .select("court_name, category, year")
        .eq("is_published", true),
    ]);

    if (error) {
      return {
        result: emptyResult,
        facets: { courts: [], categories: [], years: [] },
        error: "Unable to load published cases at this time.",
      };
    }

    const total = count ?? 0;
    const courts = Array.from(
      new Set((facetRows ?? []).map((r) => r.court_name).filter(Boolean) as string[])
    ).sort();
    const categories = Array.from(
      new Set((facetRows ?? []).map((r) => r.category).filter(Boolean) as string[])
    ).sort();
    const years = Array.from(
      new Set((facetRows ?? []).map((r) => r.year).filter(Boolean) as string[])
    ).sort((a, b) => b.localeCompare(a));

    return {
      result: {
        items: data ?? [],
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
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
  const supabase = createSupabasePublicClient();
  if (!supabase) return null;

  try {
    const { data } = await supabase
      .from("past_cases")
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();

    return data ?? null;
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
    const { data } = await supabase
      .from("past_cases")
      .select("id, updated_at")
      .eq("is_published", true)
      .order("updated_at", { ascending: false })
      .limit(500);

    return data ?? [];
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
