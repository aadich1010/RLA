import type { Metadata } from "next";
import { ShieldCheck, Clock, Landmark } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { CaseTrackerForm } from "@/components/tracker/CaseTrackerForm";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPublicFirmConfig } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Court Case Tracking System",
    description:
      "Track active court case status, next hearing dates, and bench assignments for matters before the Lahore High Court, Supreme Court of Pakistan, and District & Sessions Courts Lahore.",
    path: "/track-case",
    config,
  });
}

export default async function TrackCasePage() {
  const config = await getPublicFirmConfig();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Case Tracking", path: "/track-case" },
        ])}
      />

      <PageHeader
        kicker="Client Matter Portal"
        title="Court Case Tracking System"
        description="Check current hearing dates, bench details, and procedural status for matters tracked by Rehmat Law Associates across superior and district courts."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Case Tracking" },
        ]}
      />

      <section className="bg-ivory py-10 lg:py-14">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <CaseTrackerForm />
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <div className="rounded-sm border border-champagne/25 bg-midnight p-7 text-ivory">
                <p className="editorial-kicker mb-3">How Case Tracking Works</p>
                <h2 className="font-serif text-xl font-medium text-ivory">
                  Transparent Verification &amp; Clerk Oversight
                </h2>
                <ul className="mt-5 space-y-4 text-xs leading-relaxed text-ivory/75">
                  <li className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                    <span>
                      <strong className="text-ivory">12-Hour Smart Cache:</strong>{" "}
                      Permitted external court lookups are cached for 12 hours to
                      deliver rapid responses while minimizing portal load.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                    <span>
                      <strong className="text-ivory">Clear Data Provenance:</strong>{" "}
                      Every result clearly distinguishes between externally
                      synchronized court portal records and clerk-maintained
                      chambers entries.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                    <span>
                      <strong className="text-ivory">Supported Forums:</strong>{" "}
                      Lahore High Court (Principal Seat &amp; Benches), Supreme
                      Court of Pakistan, Federal Constitutional Court, District
                      &amp; Sessions Courts, Board of Revenue (BOR), Cooperative
                      Courts, Service/Labour/Drugs/Defamation Tribunals, and the
                      RLA Cases Docket.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="surface-card p-6 text-xs leading-relaxed text-mutedslate">
                <p className="font-semibold uppercase tracking-[0.14em] text-midnight">
                  Procedural Notice
                </p>
                <p className="mt-2">
                  Court cause lists and bench schedules may be revised by the
                  Hon&apos;ble Court Registrar at short notice. Always confirm
                  final attendance timings with your assigned advocate or court
                  clerk prior to a hearing.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
