import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { CaseFilters } from "@/components/cases/CaseFilters";
import { CaseCard } from "@/components/cases/CaseCard";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { CardGridSkeleton } from "@/components/ui/LoadingSkeleton";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPublicFirmConfig, getPublishedCases } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Previous Cases & Published Judgments",
    description:
      "Search and browse published judgments, legal summaries, and case-law records maintained by Rehmat Law Associates in Lahore, Pakistan.",
    path: "/cases",
    config,
  });
}

interface CasesPageProps {
  searchParams: Promise<{
    search?: string;
    court?: string;
    category?: string;
    year?: string;
    page?: string;
  }>;
}

export default async function CasesPage({ searchParams }: CasesPageProps) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const [config, { result, facets, error }] = await Promise.all([
    getPublicFirmConfig(),
    getPublishedCases({
      search: params.search,
      court: params.court,
      category: params.category,
      year: params.year,
      page,
      pageSize: 9,
    }),
  ]);

  function buildPageHref(nextPage: number): string {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.court) qs.set("court", params.court);
    if (params.category) qs.set("category", params.category);
    if (params.year) qs.set("year", params.year);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const str = qs.toString();
    return str ? `/cases?${str}` : "/cases";
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Previous Cases", path: "/cases" },
        ])}
      />

      <PageHeader
        kicker="Case-Law Directory"
        title="Previous Cases & Judgments Archive"
        description="A searchable repository of published case summaries, legal dispositions, and downloadable judgment documents curated by our chambers."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Previous Cases" },
        ]}
      />

      <section className="bg-ivory py-10 lg:py-14">
        <div className="container">
          <Suspense fallback={<CardGridSkeleton count={3} />}>
            <CaseFilters
              courts={facets.courts}
              categories={facets.categories}
              years={facets.years}
            />
          </Suspense>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-mutedslate">
            <p className="font-data">
              Showing{" "}
              <strong className="font-semibold text-midnight">
                {result.items.length}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-midnight">
                {result.total}
              </strong>{" "}
              published matter{result.total === 1 ? "" : "s"}
            </p>
            <p>All records reflect verified published matters curated by Rehmat Law Associates.</p>
          </div>

          {error ? (
            <ErrorState message={error} />
          ) : result.items.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {result.items.map((item) => (
                  <CaseCard key={item.id} item={item} />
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
              title="No Published Cases Match Your Criteria"
              description={
                params.search || params.court || params.category || params.year
                  ? "Try clearing one or more active search filters to browse all published judgments."
                  : "Published cases and judgment PDFs added by administrators via the CMS will appear in this archive."
              }
              action={
                params.search || params.court || params.category || params.year ? (
                  <Link href="/cases" className="btn-navy">
                    View All Cases
                  </Link>
                ) : (
                  <Link href="/contact" className="btn-outline-navy">
                    Request Legal Consultation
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
