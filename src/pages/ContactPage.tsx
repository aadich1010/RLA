import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/ui/PageHeader";
import { ConsultationForm } from "@/components/contact/ConsultationForm";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { JsonLd } from "@/components/ui/JsonLd";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function ContactPage() {
  const { firmConfig: config } = useSiteConfig();
  const [searchParams] = useSearchParams();
  const practiceArea = searchParams.get("practiceArea") ?? "";

  usePageMeta({
    fullTitle: "Contact Lawyers in Lahore | Rehmat Law Associates",
    description:
      "Book a confidential legal consultation with Rehmat Law Associates in Lahore via online inquiry or phone for corporate, civil, family & High Court cases.",
    path: "/contact",
    firmName: config.firmName,
    siteUrl: config.siteUrl,
  });

  return (
    <>
      <JsonLd
        id="ld-breadcrumb"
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
                key={practiceArea}
                defaultPracticeArea={practiceArea}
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
