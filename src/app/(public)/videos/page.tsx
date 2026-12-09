import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { VideoFilters } from "@/components/videos/VideoFilters";
import { VideoCard } from "@/components/videos/VideoCard";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { CardGridSkeleton } from "@/components/ui/LoadingSkeleton";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPublicFirmConfig, getPublishedVideos } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd, buildVideoObjectsJsonLd } from "@/lib/seo/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Legal Insights & Video Briefings",
    description:
      "Watch legal briefings, corporate compliance explanations, property law guidance, and Pakistani statutory insights published by Rehmat Law Associates.",
    path: "/videos",
    config,
  });
}

interface VideosPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    page?: string;
  }>;
}

export default async function VideosPage({ searchParams }: VideosPageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const [config, { result, categories, error }] = await Promise.all([
    getPublicFirmConfig(),
    getPublishedVideos({
      search: params.search,
      category: params.category,
      page,
      pageSize: 9,
    }),
  ]);

  function buildPageHref(nextPage: number): string {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.category) qs.set("category", params.category);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const str = qs.toString();
    return str ? `/videos?${str}` : "/videos";
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Legal Insights", path: "/videos" },
        ])}
      />
      {result.items.length > 0 && (
        <JsonLd data={buildVideoObjectsJsonLd(result.items, config)} />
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
          <Suspense fallback={<CardGridSkeleton count={3} />}>
            <VideoFilters categories={categories} />
          </Suspense>

          {error ? (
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
                params.search || params.category
                  ? "No published briefings matched your search or topic filter."
                  : "Legal briefings added through the Rehmat Law Associates Admin CMS will be published here automatically."
              }
              action={
                params.search || params.category ? (
                  <Link href="/videos" className="btn-navy">
                    Reset Filters
                  </Link>
                ) : (
                  <Link href="/contact" className="btn-outline-navy">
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
