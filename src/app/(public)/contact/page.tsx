import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { ConsultationForm } from "@/components/contact/ConsultationForm";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPublicFirmConfig } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Contact & Confidential Consultation",
    description:
      "Schedule a confidential legal consultation with Rehmat Law Associates in Lahore, Pakistan. Contact our chambers by consultation form, telephone, or WhatsApp.",
    path: "/contact",
    config,
  });
}

interface ContactPageProps {
  searchParams: Promise<{ practiceArea?: string }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const params = await searchParams;
  const config = await getPublicFirmConfig();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />

      <PageHeader
        kicker="Chambers Consultation"
        title="Contact Rehmat Law Associates"
        description="Submit a confidential inquiry to arrange an initial legal consultation with our advocates in Lahore or via scheduled online conference."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <section className="bg-ivory py-10 lg:py-14">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ConsultationForm
                defaultPracticeArea={params.practiceArea ?? ""}
              />
            </div>
            <div className="lg:col-span-5">
              <ContactInfo config={config} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
