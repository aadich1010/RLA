import "server-only";
import { unstable_noStore as noStore } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { mergeFirmConfig } from "@/config/site";
import type {
  LegalVideoRow,
  PaginatedResult,
  ResolvedFirmConfig,
  SiteContentOverrideRow,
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
