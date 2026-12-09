import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Scale,
  ShieldCheck,
  BookOpenCheck,
  Landmark,
  Compass,
  Handshake,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TeamSection } from "@/components/about/TeamSection";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPublicFirmConfig } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { REPRESENTATION_FORUMS } from "@/config/site";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "About the Firm",
    description:
      "Learn about Rehmat Law Associates in Lahore, Pakistan — our legal philosophy, institutional standards, client-first commitment, and representation forums.",
    path: "/about",
    config,
  });
}

const PROFESSIONAL_STANDARDS = [
  {
    icon: ShieldCheck,
    title: "Confidentiality & Discretion",
    text: "Every consultation, corporate document, and litigation strategy is protected by strict professional secrecy and secure internal handling.",
  },
  {
    icon: BookOpenCheck,
    title: "Methodical Research Discipline",
    text: "We treat preparation as decisive — grounding every petition, contract, and written opinion in current statutory law and superior court precedent.",
  },
  {
    icon: Compass,
    title: "Candid Risk Assessment",
    text: "Clients deserve realistic legal evaluation rather than assurances divorced from law. We communicate merits, procedural stages, and options clearly.",
  },
  {
    icon: Handshake,
    title: "Enduring Client Stewardship",
    text: "Our practice is built on sustained professional trust with businesses, institutions, and families across Pakistan and the overseas diaspora.",
  },
];

export default async function AboutPage() {
  const config = await getPublicFirmConfig();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "About the Firm", path: "/about" },
        ])}
      />

      <PageHeader
        kicker="Firm Profile"
        title="About Rehmat Law Associates"
        description="A distinguished Lahore legal practice committed to strategic counsel, principled advocacy, and enduring client trust across Pakistan."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
      />

      {/* Firm Overview */}
      <section className="bg-ivory py-20 lg:py-24">
        <div className="container">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SectionHeading
                kicker="Firm Overview"
                title="Dedicated to Legal Authority, Clarity, and Discretion"
              />
            </div>
            <div className="space-y-5 text-base leading-relaxed text-mutedslate lg:col-span-7">
              <p>
                Headquartered in Lahore, Pakistan,{" "}
                <strong className="font-semibold text-midnight">
                  {config.firmName}
                </strong>{" "}
                provides litigation, constitutional advocacy, and corporate and
                commercial legal advisory to enterprises, institutions,
                executives, families, and overseas Pakistanis.
              </p>
              <p>
                Legal disputes and commercial decisions rarely exist in
                isolation. Our chambers combine courtroom discipline with
                practical commercial judgment — ensuring that every legal
                strategy protects both immediate rights and long-term stability.
              </p>
              <p>
                Whether advising a growing corporation on SECP governance and
                tax exposure or representing a client in urgent writ, civil, or
                appellate proceedings, we bring structured preparation and
                unwavering ethical standards to every engagement.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Legal Team */}
      <TeamSection />

      {/* Mission & Vision */}
      <section className="border-b border-midnight/10 bg-ivory py-20 lg:py-24">
        <div className="container">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="surface-card border-t-2 border-t-champagne p-8 sm:p-10">
              <p className="editorial-kicker mb-3">Our Mission</p>
              <h2 className="font-serif text-2xl font-medium text-midnight sm:text-3xl">
                Principled Representation With Strategic Clarity
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-mutedslate sm:text-base">
                To deliver rigorous, transparent, and commercially sound legal
                representation that safeguards client rights, upholds
                constitutional and statutory integrity, and simplifies complex
                legal pathways through diligent preparation.
              </p>
            </div>

            <div className="rounded-sm border border-champagne/25 bg-midnight p-8 text-ivory shadow-editorial sm:p-10">
              <p className="editorial-kicker mb-3">Our Vision</p>
              <h2 className="font-serif text-2xl font-medium text-ivory sm:text-3xl">
                An Institution of Enduring Legal Trust in Pakistan
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ivory/75 sm:text-base">
                To stand as a benchmark corporate and litigation law practice in
                Lahore — recognized by clients, institutions, and peers for
                analytical excellence, modern client service, and unyielding
                adherence to professional ethics.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Legal Philosophy & Professional Standards */}
      <section className="bg-white py-20 lg:py-24">
        <div className="container">
          <SectionHeading
            kicker="Legal & Practice Philosophy"
            title="The Pillars Governing Every Instruction"
            description="Every file opened at Rehmat Law Associates is managed under clear professional benchmarks."
          />

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {PROFESSIONAL_STANDARDS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="surface-card p-7 sm:p-8">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne shadow-[0_2px_8px_-2px_rgba(10,17,40,0.3)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-xl font-medium text-midnight">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-mutedslate">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Forums of Representation */}
      <section className="border-t border-midnight/10 bg-navy py-20 text-ivory">
        <div className="container">
          <SectionHeading
            kicker="Judicial & Regulatory Forums"
            title="Areas of Representation Across Pakistan"
            description="Our practice spans trial, appellate, constitutional, and regulatory forums, subject to verified advocate enrollment for each specific forum."
            theme="dark"
          />

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {REPRESENTATION_FORUMS.map((forum) => (
              <div
                key={forum.name}
                className="rounded-sm border border-white/10 bg-midnight/70 p-6"
              >
                <div className="flex items-center gap-3">
                  <Landmark className="h-5 w-5 text-champagne" />
                  <h3 className="font-serif text-lg font-medium text-ivory">
                    {forum.name}
                  </h3>
                </div>
                <p className="mt-2.5 text-sm text-ivory/70">{forum.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing Contact CTA */}
      <section className="bg-white py-20">
        <div className="container">
          <div className="flex flex-col items-start justify-between gap-8 rounded-sm border border-midnight/15 bg-ivory p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
                <Scale className="h-4 w-4" />
                Confidential Engagement
              </div>
              <h2 className="font-serif text-2xl font-medium text-midnight sm:text-3xl">
                Speak With Our Legal Team in Lahore
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-mutedslate sm:text-base">
                Arrange a private consultation to evaluate your legal position,
                corporate documentation, or active court proceeding.
              </p>
            </div>
            <Link href="/contact" className="btn-navy shrink-0 px-7 py-4">
              Request Consultation
              <ArrowRight className="h-4 w-4 text-champagne" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
