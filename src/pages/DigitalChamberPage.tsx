import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { AILegalWarRoom } from "@/components/chamber/AILegalWarRoom";
import { AILegalNoticeGenerator } from "@/components/chamber/AILegalNoticeGenerator";
import { BareActsLibrary } from "@/components/chamber/BareActsLibrary";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function DigitalChamberPage() {
  const { firmConfig: config } = useSiteConfig();

  usePageMeta({
    fullTitle: "AI Digital Law Chamber & Bare Acts Library | Rehmat Law Associates",
    description:
      "Interactive Pakistani legal strategy simulator, instant legal notice generator, and searchable Pakistan Bare Acts library by Rehmat Law Associates, Lahore.",
    path: "/ai-chamber",
    firmName: config.firmName,
    siteUrl: config.siteUrl,
  });

  return (
    <>
      <JsonLd
        id="ld-breadcrumb"
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "AI Digital Chamber", path: "/ai-chamber" },
        ])}
      />

      <PageHeader
        kicker="Digital AI Law Chamber"
        title="AI Strategy War-Room, Notice Generator & Bare Acts"
        description="Simulate case readiness and injunctive relief, preview formal Pakistani statutory legal notices, and search bilingual Pakistan Bare Acts provisions."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "AI Digital Chamber" },
        ]}
      />

      <AILegalWarRoom />

      <section className="border-b border-midnight/10 bg-[#FAF8F5]">
        <AILegalNoticeGenerator />
      </section>

      <section className="bg-ivory">
        <BareActsLibrary />
      </section>
    </>
  );
}
