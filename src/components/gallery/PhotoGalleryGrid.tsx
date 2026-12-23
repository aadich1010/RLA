import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import {
  GALLERY_CATEGORIES,
  type GalleryCategory,
  type GalleryPhotoItem,
} from "@/config/gallery";
import { cn } from "@/lib/utils/cn";

interface PhotoGalleryGridProps {
  photos: GalleryPhotoItem[];
}

export function PhotoGalleryGrid({ photos }: PhotoGalleryGridProps) {
  const [activeCategory, setActiveCategory] = useState<"All" | GalleryCategory>(
    "All"
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filteredPhotos =
    activeCategory === "All"
      ? photos
      : photos.filter((photo) => photo.category === activeCategory);

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
  }, []);

  const showPrevious = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filteredPhotos.length === 0) return null;
      return (prev - 1 + filteredPhotos.length) % filteredPhotos.length;
    });
  }, [filteredPhotos.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filteredPhotos.length === 0) return null;
      return (prev + 1) % filteredPhotos.length;
    });
  }, [filteredPhotos.length]);

  useEffect(() => {
    if (activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowLeft") showPrevious();
      else if (event.key === "ArrowRight") showNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, closeLightbox, showNext, showPrevious]);

  const activePhoto =
    activeIndex !== null ? (filteredPhotos[activeIndex] ?? null) : null;

  return (
    <>
      {/* Category Filter Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-midnight/10 pb-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Gallery categories">
          {GALLERY_CATEGORIES.map((category) => {
            const isSelected = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveCategory(category);
                  setActiveIndex(null);
                }}
                className={cn(
                  "rounded-sm border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-all duration-200",
                  isSelected
                    ? "border-midnight bg-midnight text-champagne shadow-editorial"
                    : "border-midnight/15 bg-white text-midnight hover:border-champagne hover:bg-champagne/10"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>

        <p className="font-data text-xs uppercase tracking-[0.14em] text-mutedslate">
          Showing {filteredPhotos.length} photograph
          {filteredPhotos.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Responsive Editorial Photo Grid */}
      {filteredPhotos.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="font-serif text-lg font-medium text-midnight">
            No Photographs in This Category
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-mutedslate">
            {activeCategory === "All"
              ? "Photographs added through the Counsel Portal Gallery CMS will appear here automatically."
              : `No published photographs are currently filed under "${activeCategory}".`}
          </p>
          {activeCategory !== "All" && (
            <button
              type="button"
              onClick={() => setActiveCategory("All")}
              className="btn-outline-navy mt-5 px-4 py-2 text-xs"
            >
              Show All Photographs
            </button>
          )}
        </div>
      ) : (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredPhotos.map((photo, index) => (
          <article key={photo.id} className="h-full">
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View photograph: ${photo.title}`}
              className="group surface-card flex h-full w-full flex-col overflow-hidden text-left transition-all duration-300 hover:-translate-y-1 hover:border-champagne/65 hover:shadow-editorial-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#07162E]">
                <img
                  src={photo.src}
                  alt={
                    photo.title.toLowerCase().includes("rehmat law")
                      ? `${photo.title} — ${photo.subtitle}`
                      : `${photo.title} — ${photo.subtitle} | Rehmat Law Associates, Lahore`
                  }
                  width={photo.width ?? 1200}
                  height={photo.height ?? 900}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: photo.objectPosition || "50% 25%" }}
                  className={cn(
                    "absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-[1.03]",
                    photo.objectFit === "contain"
                      ? "object-contain"
                      : "object-cover"
                  )}
                />
                {photo.objectFit !== "contain" && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-midnight/55 via-midnight/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95"
                  />
                )}

                {photo.objectFit !== "contain" && (
                  <span className="absolute left-3.5 top-3.5 rounded-sm border border-champagne/45 bg-midnight/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne backdrop-blur-sm">
                    {photo.category}
                  </span>
                )}

                <span className="absolute bottom-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-sm border border-champagne/60 bg-midnight/85 text-champagne opacity-90 transition-all duration-200 group-hover:scale-105 group-hover:bg-champagne group-hover:text-midnight">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h2 className="font-serif text-lg font-semibold leading-snug text-midnight transition-colors group-hover:text-navy">
                    {photo.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-mutedslate">
                    {photo.subtitle}
                  </p>
                </div>
              </div>
            </button>
          </article>
        ))}
      </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={closeLightbox}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-midnight/90 p-4 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex w-full max-w-4xl flex-col"
          >
            {/* Top Caption & Close Bar */}
            <div className="mb-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  {activePhoto.category} &bull; {activeIndex + 1} /{" "}
                  {filteredPhotos.length}
                </p>
                <h3 className="truncate font-serif text-lg font-medium text-ivory">
                  {activePhoto.title}
                </h3>
                <p className="truncate text-xs text-ivory/70">
                  {activePhoto.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close photograph viewer"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-midnight/80 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-midnight"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Image Stage */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-champagne/35 bg-black shadow-2xl">
              <img
                src={activePhoto.src}
                alt={
                  activePhoto.title.toLowerCase().includes("rehmat law")
                    ? `${activePhoto.title} — ${activePhoto.subtitle}`
                    : `${activePhoto.title} — ${activePhoto.subtitle} | Rehmat Law Associates, Lahore`
                }
                width={activePhoto.width ?? 1200}
                height={activePhoto.height ?? 900}
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain"
              />

              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevious}
                    aria-label="Previous photograph"
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-midnight/80 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-midnight"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next photograph"
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-midnight/80 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-midnight"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
