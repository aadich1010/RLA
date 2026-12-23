import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/ui/PageHeader";
import { VideoFilters } from "@/components/videos/VideoFilters";
import { VideoCard } from "@/components/videos/VideoCard";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { CardGridSkeleton } from "@/components/ui/LoadingSkeleton";
import { JsonLd } from "@/components/ui/JsonLd";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { fetchPublicVideos } from "@/lib/api/client";
import { buildBreadcrumbJsonLd, buildVideoObjectsJsonLd } from "@/lib/seo/json-ld";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { LegalVideoRow, PaginatedResult } from "@/types";

export function VideosPage() {
  const { firmConfig: config } = useSiteConfig();
  const [searchParams] = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const category = searchParams.get("category") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [result, setResult] = useState<PaginatedResult<LegalVideoRow>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 9,
    totalPages: 0,
  });

  usePageMeta({
    fullTitle: "Lahore Legal Insights & Videos | Rehmat Law Associates",
    description:
      "Watch legal briefings by Lahore advocates on Pakistani corporate compliance, property disputes, family law & tax updates. Contact us for legal advice.",
    path: "/videos",
    firmName: config.firmName,
    siteUrl: config.siteUrl,
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchPublicVideos({ search, category, page, pageSize: 9 })
      .then((res) => {
        if (cancelled) return;
        setResult(res.result);
        setCategories(res.categories);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to connect to the legal media library right now."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, category, page]);

  function buildPageHref(nextPage: number): string {
    const qs = new URLSearchParams();
    if (search) qs.set("search", search);
    if (category) qs.set("category", category);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const str = qs.toString();
    return str ? `/videos?${str}` : "/videos";
  }

  return (
    <>
      <JsonLd
        id="ld-breadcrumb"
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Legal Insights", path: "/videos" },
        ])}
      />
      {result.items.length > 0 && (
        <JsonLd id="ld-videos" data={buildVideoObjectsJsonLd(result.items, config)} />
      )}

      <PageHeader
        kicker="Legal Media Library"
        title="Legal Insights & Video Briefings"
        description="Curated legal commentary and practical briefings addressing Pakistani corporate, constitutional, property, family, and tax law."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Legal Insights" },
        ]}
      />

      <section className="bg-ivory py-10 lg:py-14">
        <div className="container">
          <VideoFilters categories={categories} />

          {loading ? (
            <CardGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} />
          ) : result.items.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {result.items.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
              <Pagination
                currentPage={result.page}
                totalPages={result.totalPages}
                buildHref={buildPageHref}
              />
            </>
          ) : (
            <EmptyState
              title="No Legal Videos Found"
              description={
                search || category
                  ? "No published briefings matched your search or topic filter."
                  : "Legal briefings added through the Rehmat Law Associates Counsel Portal will be published here automatically."
              }
              action={
                search || category ? (
                  <Link to="/videos" className="btn-navy">
                    Reset Filters
                  </Link>
                ) : (
                  <Link to="/contact" className="btn-outline-navy">
                    Ask Our Legal Team
                  </Link>
                )
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
