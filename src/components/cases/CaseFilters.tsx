"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search, RotateCcw } from "lucide-react";

interface CaseFiltersProps {
  courts: string[];
  categories: string[];
  years: string[];
}

export function CaseFilters({ courts, categories, years }: CaseFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const urlSearch = searchParams.get("search") ?? "";
  const urlCourt = searchParams.get("court") ?? "";
  const urlCategory = searchParams.get("category") ?? "";
  const urlYear = searchParams.get("year") ?? "";

  const [search, setSearch] = useState(urlSearch);
  const [court, setCourt] = useState(urlCourt);
  const [category, setCategory] = useState(urlCategory);
  const [year, setYear] = useState(urlYear);

  useEffect(() => {
    setSearch(urlSearch);
    setCourt(urlCourt);
    setCategory(urlCategory);
    setYear(urlYear);
  }, [urlSearch, urlCourt, urlCategory, urlYear]);

  function applyFilters(next: {
    search?: string;
    court?: string;
    category?: string;
    year?: string;
  }) {
    const params = new URLSearchParams();
    const s = (next.search ?? search).trim();
    const c = (next.court ?? court).trim();
    const cat = (next.category ?? category).trim();
    const y = (next.year ?? year).trim();

    if (s) params.set("search", s);
    if (c) params.set("court", c);
    if (cat) params.set("category", cat);
    if (y) params.set("year", y);

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/cases?${qs}` : "/cases");
    });
  }

  function handleReset() {
    setSearch("");
    setCourt("");
    setCategory("");
    setYear("");
    startTransition(() => {
      router.push("/cases");
    });
  }

  const hasActiveFilters = Boolean(search || court || category || year);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        applyFilters({});
      }}
      className="surface-card mb-8 p-5 sm:p-6"
    >
      <div className="grid gap-4 md:grid-cols-12">
        <div className="md:col-span-4">
          <label htmlFor="case-search" className="form-label">
            Search Title or Case Number
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
            <input
              id="case-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g., W.P. 1420 or Contract Dispute"
              className="form-input pl-10"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="case-court" className="form-label">
            Court / Forum
          </label>
          <select
            id="case-court"
            value={court}
            onChange={(e) => {
              setCourt(e.target.value);
              applyFilters({ court: e.target.value });
            }}
            className="form-input"
          >
            <option value="">All Courts</option>
            {courts.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="case-category" className="form-label">
            Practice Category
          </label>
          <select
            id="case-category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              applyFilters({ category: e.target.value });
            }}
            className="form-input"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="case-year" className="form-label">
            Year
          </label>
          <select
            id="case-year"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              applyFilters({ year: e.target.value });
            }}
            className="form-input font-data"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-midnight/10 pt-4">
        <p className="text-xs text-mutedslate">
          {isPending ? "Updating case directory..." : "Filter published judgments and case summaries."}
        </p>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-mutedslate hover:text-midnight"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="btn-navy px-5 py-2.5"
          >
            Search Archive
          </button>
        </div>
      </div>
    </form>
  );
}
