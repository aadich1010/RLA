import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { PRACTICE_AREAS, getPracticeAreaBySlug } from "@/config/practice-areas";
import { getPublicFirmConfig } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Practice Areas & Legal Services",
    description:
      "Explore Rehmat Law Associates' legal services in Lahore: corporate & commercial law, constitutional writ petitions, civil & property litigation, criminal defense, family law, taxation & customs (FBR), cooperative housing societies, revenue matters, service matters, legal advisory, drafting, vetting, and revocation.",
    path: "/services",
    config,
  });
}

export default async function ServicesPage() {
  const config = await getPublicFirmConfig();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Practice Areas", path: "/services" },
        ])}
      />

      <PageHeader
        kicker="Practice Directory"
        title="Legal Services & Practice Areas"
        description="Structured legal representation and advisory tailored for corporate leaders, private clients, and litigants across Lahore and Pakistan."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Practice Areas" },
        ]}
        actions={
          <Link href="/contact" className="btn-gold">
            Book Consultation
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* Quick Anchor Directory */}
      <section
        aria-label="Practice area navigation"
        className="sticky top-[68px] z-30 border-b border-midnight/10 bg-white/95 py-3.5 backdrop-blur-md"
      >
        <div className="container flex gap-2 overflow-x-auto pb-1 sm:pb-0">
          {PRACTICE_AREAS.map((area) => (
            <a
              key={area.slug}
              href={`#${area.slug}`}
              className="shrink-0 rounded-sm border border-midnight/15 bg-ivory px-3.5 py-1.5 text-xs font-medium text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-ivory"
            >
              {area.shortTitle}
            </a>
          ))}
        </div>
      </section>

      {/* Detailed Practice Area Sections */}
      <section className="bg-ivory py-16 lg:py-24">
        <div className="container space-y-12">
          {PRACTICE_AREAS.map((area, index) => {
            const related = area.relatedSlugs
              .map((slug) => getPracticeAreaBySlug(slug))
              .filter(Boolean);

            return (
              <article
                key={area.slug}
                id={area.slug}
                className="scroll-mt-36 surface-card overflow-hidden"
              >
                <div className="border-b border-midnight/10 bg-white px-6 py-7 sm:px-9 sm:py-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-data text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
                        Practice Area {String(index + 1).padStart(2, "0")}
                      </p>
                      <h2 className="mt-2 font-serif text-2xl font-medium text-midnight sm:text-3xl">
                        {area.title}
                      </h2>
                    </div>
                    <Link
                      href={`/contact?practiceArea=${encodeURIComponent(area.title)}`}
                      className="btn-navy px-5 py-2.5"
                    >
                      Consult on This Matter
                      <ArrowRight className="h-3.5 w-3.5 text-champagne" />
                    </Link>
                  </div>
                  <p className="mt-4 max-w-4xl text-sm leading-relaxed text-mutedslate sm:text-base">
                    {area.description}
                  </p>
                </div>

                <div className="grid gap-8 bg-ivory/50 px-6 py-7 sm:px-9 sm:py-8 lg:grid-cols-2">
                  <div>
                    <h3 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.18em] text-midnight">
                      <FileText className="h-4 w-4 text-champagne" />
                      Legal Scope of Representation
                    </h3>
                    <ul className="mt-4 space-y-3">
                      {area.legalScope.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-midnight/85"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-midnight">
                      Common Client Requirements
                    </h3>
                    <ul className="mt-4 space-y-3">
                      {area.clientRequirements.map((req) => (
                        <li
                          key={req}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-mutedslate"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne"
                            aria-hidden="true"
                          />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>

                    {related.length > 0 && (
                      <div className="mt-6 border-t border-midnight/10 pt-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                          Related Legal Services
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {related.map((rel) =>
                            rel ? (
                              <a
                                key={rel.slug}
                                href={`#${rel.slug}`}
                                className="rounded-sm border border-midnight/15 bg-white px-3 py-1 text-xs font-medium text-midnight transition-colors hover:border-champagne hover:text-champagne"
                              >
                                {rel.title}
                              </a>
                            ) : null
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
