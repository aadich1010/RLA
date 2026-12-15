import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Video } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { PhotoGalleryGrid } from "@/components/gallery/PhotoGalleryGrid";
import { GALLERY_PHOTOS } from "@/config/gallery";
import { getPublicFirmConfig } from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Chambers Gallery",
    description:
      "Explore photographs of Rehmat Law Associates chambers, leadership, and legal counsel in Lahore, Pakistan.",
    path: "/gallery",
    config,
  });
}

export default async function GalleryPage() {
  const config = await getPublicFirmConfig();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd(config.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Gallery", path: "/gallery" },
        ])}
      />

      <PageHeader
        kicker="Chambers Archive"
        title="Gallery"
        description="A visual showcase of Rehmat Law Associates — our Lahore chambers, principal partners, and dedicated legal counsel."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Gallery" }]}
      />

      <section className="bg-ivory py-12 lg:py-16">
        <div className="container">
          <PhotoGalleryGrid photos={GALLERY_PHOTOS} />

          {/* Related Media & Consultation Strip */}
          <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-sm border border-midnight/15 bg-midnight px-6 py-7 text-ivory sm:flex-row sm:items-center sm:px-8">
            <div>
              <p className="editorial-kicker mb-1.5">Legal Media Library</p>
              <h2 className="font-serif text-xl font-medium text-ivory sm:text-2xl">
                Looking for Legal Insight Videos &amp; Briefings?
              </h2>
              <p className="mt-1 text-sm text-ivory/70">
                Watch statutory commentary and legal awareness sessions published
                by our chambers.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/videos" className="btn-gold whitespace-nowrap px-5 py-3">
                <Video className="h-4 w-4" aria-hidden="true" />
                Watch Videos
              </Link>
              <Link
                href="/contact"
                className="btn-outline-light whitespace-nowrap px-5 py-3"
              >
                Schedule Consultation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
