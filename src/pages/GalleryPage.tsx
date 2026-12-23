import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Video } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { PhotoGalleryGrid } from "@/components/gallery/PhotoGalleryGrid";
import { GALLERY_PHOTOS, type GalleryPhotoItem } from "@/config/gallery";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { fetchPublicGallery } from "@/lib/api/client";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function GalleryPage() {
  const { firmConfig: config } = useSiteConfig();
  const [photos, setPhotos] = useState<GalleryPhotoItem[]>(GALLERY_PHOTOS);

  usePageMeta({
    fullTitle: "Lahore Chambers Gallery | Rehmat Law Associates",
    description:
      "View photos of Rehmat Law Associates Lahore chambers, senior partners, and legal counsel team. Connect with our advocates for confidential consultation.",
    path: "/gallery",
    firmName: config.firmName,
    siteUrl: config.siteUrl,
    ogImage: "/images/hero-chambers.jpg",
    ogImageAlt: "Rehmat Law Associates Chambers and Advocates in Lahore, Pakistan",
    ogImageWidth: 1376,
    ogImageHeight: 768,
  });

  useEffect(() => {
    let cancelled = false;
    fetchPublicGallery()
      .then((items) => {
        if (!cancelled) {
          setPhotos(items);
        }
      })
      .catch(() => {
        // Fallback smoothly to bundled GALLERY_PHOTOS when PHP API is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <JsonLd
        id="ld-breadcrumb"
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
          <PhotoGalleryGrid photos={photos} />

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
              <Link to="/videos" className="btn-gold whitespace-nowrap px-5 py-3">
                <Video className="h-4 w-4" aria-hidden="true" />
                Watch Videos
              </Link>
              <Link
                to="/contact"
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
