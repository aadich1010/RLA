import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  buildHref,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  return (
    <nav
      aria-label="Pagination"
      className={cn("mt-10 flex items-center justify-center gap-2", className)}
    >
      {currentPage > 1 ? (
        <Link
          to={buildHref(currentPage - 1)}
          className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-white px-3.5 py-2 text-xs font-medium text-midnight transition-all duration-200 hover:border-champagne hover:bg-champagne/15 hover:text-midnight"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </Link>
      ) : (
        <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-sm border border-midnight/10 bg-ivory px-3.5 py-2 text-xs font-medium text-mutedslate/50">
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </span>
      )}

      <div className="flex items-center gap-1.5 font-data">
        {pages.map((page) => {
          const isCurrent = page === currentPage;
          return (
            <Link
              key={page}
              to={buildHref(page)}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-sm border text-xs font-semibold transition-all duration-200",
                isCurrent
                  ? "border-midnight bg-midnight text-ivory"
                  : "border-midnight/15 bg-white text-midnight hover:border-champagne hover:bg-champagne/15 hover:text-midnight"
              )}
            >
              {page}
            </Link>
          );
        })}
      </div>

      {currentPage < totalPages ? (
        <Link
          to={buildHref(currentPage + 1)}
          className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-white px-3.5 py-2 text-xs font-medium text-midnight transition-all duration-200 hover:border-champagne hover:bg-champagne/15 hover:text-midnight"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      ) : (
        <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-sm border border-midnight/10 bg-ivory px-3.5 py-2 text-xs font-medium text-mutedslate/50">
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      )}
    </nav>
  );
}
