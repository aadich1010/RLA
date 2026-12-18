import { useNavigate, useSearchParams } from "react-router-dom";
import { useState, useTransition } from "react";
import { Search, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface VideoFiltersProps {
  categories: string[];
}

export function VideoFilters({ categories }: VideoFiltersProps) {
  const navigateRouter = useNavigate();
  const [searchParams] = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const activeCategory = searchParams.get("category") ?? "";
  const [search, setSearch] = useState(searchParams.get("search") ?? "");

  function navigate(nextSearch: string, nextCategory: string) {
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextCategory.trim()) params.set("category", nextCategory.trim());
    const qs = params.toString();
    startTransition(() => {
      navigateRouter(qs ? `/videos?${qs}` : "/videos");
    });
  }

  return (
    <div className="surface-card mb-8 p-5 sm:p-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigate(search, activeCategory);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search legal insights by topic or keyword..."
            aria-label="Search legal videos"
            className="form-input pl-10"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="btn-navy px-6 py-3"
        >
          {isPending ? "Searching..." : "Search"}
        </button>
        {(search || activeCategory) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              navigate("", "");
            }}
            className="btn-outline-navy px-4 py-3"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </form>

      {categories.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-midnight/10 pt-4">
          <button
            type="button"
            onClick={() => navigate(search, "")}
            className={cn(
              "rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors",
              !activeCategory
                ? "border-midnight bg-midnight text-ivory"
                : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
            )}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => navigate(search, cat)}
              className={cn(
                "rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors",
                activeCategory === cat
                  ? "border-midnight bg-midnight text-ivory"
                  : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
