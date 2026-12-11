import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, CalendarClock, FileDown, Landmark, MapPin, Scale } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPublicFirmConfig, getPublishedCaseById } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { formatShortDate } from "@/lib/utils/format";
import { isSafeHttpUrl } from "@/lib/utils/sanitize";

interface CaseDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: CaseDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const [config, item] = await Promise.all([
    getPublicFirmConfig(),
    getPublishedCaseById(id),
  ]);

  if (!item) {
    return buildPageMetadata({
      title: "Case Not Found",
      description: "The requested published case record could not be located.",
      path: `/cases/${id}`,
      config,
      noIndex: true,
    });
  }

  const displayTitle =
    item.case_title ||
    (item.case_number ? `Case ${item.case_number}` : `Case #${item.serial_number}`);

  return buildPageMetadata({
    title: displayTitle,
    description:
      item.summary?.slice(0, 155) ||
      `Published legal summary for ${displayTitle}${
        item.court_name ? ` before ${item.court_name}` : ""
      }.`,
    path: `/cases/${item.id}`,
    config,
  });
}

export default async function CaseDetailPage({ params }: CaseDetailPageProps) {
  const { id } = await params;
  const [config, item] = await Promise.all([
    getPublicFirmConfig(),
    getPublishedCaseById(id),
  ]);

  if (!item) {
    notFound();
  }

  const hasSafePdf = isSafeHttpUrl(item.pdf_url);
  const displayTitle =
    item.case_title ||
    (item.case_number ? `Case ${item.case_number}` : `Case #${item.serial_number}`);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Previous Cases", path: "/cases" },
          { name: displayTitle, path: `/cases/${item.id}` },
        ])}
      />

      <PageHeader
        kicker={item.category || "Published Judgment Record"}
        title={displayTitle}
        description={
          [item.court_name, item.case_number ? `Case No. ${item.case_number}` : null, item.year]
            .filter(Boolean)
            .join(" • ") || "Published legal record from Rehmat Law Associates."
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Previous Cases", href: "/cases" },
          { label: item.case_number || "Case Brief" },
        ]}
        actions={
          hasSafePdf && item.pdf_url ? (
            <a
              href={item.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold"
            >
              <FileDown className="h-4 w-4" />
              Download Judgment PDF
            </a>
          ) : undefined
        }
      />

      <section className="bg-ivory py-16 lg:py-20">
        <div className="container">
          <div className="mb-8">
            <Link
              href="/cases"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-midnight transition-colors hover:text-champagne"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Case Directory
            </Link>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div className="surface-card p-7 sm:p-9">
                <h2 className="font-serif text-2xl font-medium text-midnight">
                  Case Overview &amp; Legal Context
                </h2>
                <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-mutedslate sm:text-base">
                  {item.summary ||
                    "Full narrative summary has not been added for this matter."}
                </div>

                {item.outcome && (
                  <div className="mt-8 border-l-2 border-champagne bg-ivory p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mutedslate">
                      Recorded Disposition / Outcome
                    </p>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-midnight">
                      {item.outcome}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <div className="surface-card p-6">
                <h3 className="font-serif text-lg font-medium text-midnight">
                  Matter Reference
                </h3>
                <dl className="mt-5 space-y-4 border-t border-midnight/10 pt-4 text-sm">
                  {item.serial_number && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        Serial Number
                      </dt>
                      <dd className="mt-1 font-data font-medium text-midnight">
                        #{item.serial_number}
                      </dd>
                    </div>
                  )}
                  {item.court_name && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <Landmark className="h-3.5 w-3.5 text-champagne" />
                        Court / Forum
                      </dt>
                      <dd className="mt-1 font-medium text-midnight">
                        {item.court_name}
                      </dd>
                    </div>
                  )}
                  {item.case_number && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        Case Number
                      </dt>
                      <dd className="mt-1 font-data font-medium text-midnight">
                        {item.case_number}
                      </dd>
                    </div>
                  )}
                  {item.case_for && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        For
                      </dt>
                      <dd className="mt-1 font-medium text-midnight">
                        {item.case_for}
                      </dd>
                    </div>
                  )}
                  {item.previous_hearing_date && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                        Previous Hearing Date
                      </dt>
                      <dd className="mt-1 font-data font-medium text-midnight">
                        {formatShortDate(item.previous_hearing_date)}
                      </dd>
                    </div>
                  )}
                  {item.current_hearing_date && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                        Current Date of Hearing
                      </dt>
                      <dd className="mt-1 font-data font-medium text-midnight">
                        {formatShortDate(item.current_hearing_date)}
                      </dd>
                    </div>
                  )}
                  {item.next_hearing_date && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                        Next Date of Hearing
                      </dt>
                      <dd className="mt-1 font-data font-medium text-midnight">
                        {formatShortDate(item.next_hearing_date)}
                      </dd>
                    </div>
                  )}
                  {item.location && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <MapPin className="h-3.5 w-3.5 text-champagne" />
                        Location
                      </dt>
                      <dd className="mt-1 font-medium text-midnight">
                        {item.location}
                      </dd>
                    </div>
                  )}
                  {item.year && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <Calendar className="h-3.5 w-3.5 text-champagne" />
                        Decision Year
                      </dt>
                      <dd className="mt-1 font-data font-medium text-midnight">
                        {item.year}
                      </dd>
                    </div>
                  )}
                  {item.category && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                        <Scale className="h-3.5 w-3.5 text-champagne" />
                        Practice Category
                      </dt>
                      <dd className="mt-1 font-medium text-midnight">
                        {item.category}
                      </dd>
                    </div>
                  )}
                </dl>

                {hasSafePdf && item.pdf_url && (
                  <div className="mt-6 border-t border-midnight/10 pt-5">
                    <a
                      href={item.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-navy w-full justify-center"
                    >
                      <FileDown className="h-4 w-4 text-champagne" />
                      Open Judgment PDF
                    </a>
                  </div>
                )}
              </div>

              <div className="rounded-sm border border-champagne/25 bg-midnight p-6 text-ivory">
                <h3 className="font-serif text-lg font-medium text-ivory">
                  Facing a Similar Legal Issue?
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ivory/75">
                  Prior case dispositions depend on their distinct factual and
                  statutory records. Speak confidentially with our advocates to
                  assess your specific legal position.
                </p>
                <Link
                  href="/contact"
                  className="btn-gold mt-5 w-full justify-center py-3"
                >
                  Request Consultation
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
