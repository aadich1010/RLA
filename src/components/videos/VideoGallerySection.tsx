"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Play, X } from "lucide-react";
import type { GalleryVideoItem } from "@/config/videos";
import { getYouTubeThumbnailUrl, isValidYouTubeId } from "@/lib/youtube";
import { isSafeHttpUrl } from "@/lib/utils/sanitize";

interface VideoGallerySectionProps {
  videos: GalleryVideoItem[];
  viewAllHref?: string;
}

const NEXT_IMAGE_ALLOWED_HOSTS = new Set(["i.ytimg.com", "img.youtube.com"]);

function canUseNextImage(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const { hostname } = new URL(src);
    return (
      NEXT_IMAGE_ALLOWED_HOSTS.has(hostname) || hostname.endsWith(".supabase.co")
    );
  } catch {
    return false;
  }
}

export function VideoGallerySection({
  videos,
  viewAllHref = "/videos",
}: VideoGallerySectionProps) {
  const [activeVideo, setActiveVideo] = useState<GalleryVideoItem | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const closeModal = useCallback(() => {
    setActiveVideo(null);
  }, []);

  const openModal = useCallback((video: GalleryVideoItem) => {
    const hasYoutube = isValidYouTubeId(video.youtubeVideoId);
    const hasUploaded = isSafeHttpUrl(video.videoUrl);
    if (!hasYoutube && !hasUploaded) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setActiveVideo(video);
  }, []);

  // Lock background scrolling and handle Escape key while lightbox is open
  useEffect(() => {
    if (!activeVideo) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      lastFocusedRef.current?.focus?.();
    };
  }, [activeVideo, closeModal]);

  const activeYoutubeId =
    activeVideo && isValidYouTubeId(activeVideo.youtubeVideoId)
      ? activeVideo.youtubeVideoId
      : null;
  const activeUploadedUrl =
    activeVideo && isSafeHttpUrl(activeVideo.videoUrl)
      ? activeVideo.videoUrl
      : null;

  return (
    <>
      <section
        id="videos-section"
        aria-labelledby="videos-section-heading"
        className="scroll-mt-20 border-b border-midnight/10 bg-white py-14 lg:py-16"
      >
        <div className="container">
          {/* Section Header Row */}
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-midnight/10 pb-5">
            <div>
              <p className="editorial-kicker mb-2">Legal Insights &amp; Media</p>
              <h2
                id="videos-section-heading"
                className="font-serif text-2xl font-bold uppercase tracking-[0.12em] text-midnight sm:text-3xl"
              >
                VIDEOS
              </h2>
            </div>

            <Link
              href={viewAllHref}
              className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-mutedslate transition-colors duration-200 hover:text-champagne sm:text-[13px]"
            >
              <span>View all videos</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Responsive 3-Column Equal-Height Video Grid */}
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => {
              const validId = isValidYouTubeId(video.youtubeVideoId)
                ? video.youtubeVideoId
                : null;
              const uploadedUrl = isSafeHttpUrl(video.videoUrl)
                ? video.videoUrl
                : null;
              const isPlayable = Boolean(validId || uploadedUrl);
              const resolvedThumb =
                video.thumbnailUrl?.trim() ||
                (validId ? getYouTubeThumbnailUrl(validId, "hqdefault") : "");

              return (
                <article key={video.id} className="h-full">
                  <button
                    type="button"
                    onClick={() => openModal(video)}
                    disabled={!isPlayable}
                    aria-label={`Play video: ${video.title} by ${video.speaker}`}
                    className="group surface-card flex h-full w-full flex-col overflow-hidden text-center transition-all duration-300 hover:-translate-y-1 hover:border-champagne/60 hover:shadow-editorial-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {/* Thumbnail with Centered Circular Play Button Overlay */}
                    <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-midnight">
                      {resolvedThumb ? (
                        canUseNextImage(resolvedThumb) ? (
                          <Image
                            src={resolvedThumb}
                            alt={video.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolvedThumb}
                            alt={video.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        )
                      ) : uploadedUrl ? (
                        <video
                          src={`${uploadedUrl}#t=0.1`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-navy text-xs uppercase tracking-widest text-ivory/50">
                          Video Briefing
                        </div>
                      )}

                      {/* Atmospheric Scrim */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-midnight/35 transition-colors duration-300 group-hover:bg-midnight/20"
                      />

                      {/* Centered Circular Play Button */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-champagne/85 bg-midnight/80 text-champagne shadow-[0_8px_24px_rgba(10,17,40,0.45)] backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:border-champagne group-hover:bg-champagne group-hover:text-midnight">
                          <Play
                            className="ml-1 h-6 w-6 fill-current"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>

                    {/* Centered Title & Muted Uppercase Speaker Name */}
                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-6">
                      <h3 className="font-serif text-lg font-semibold leading-snug text-midnight transition-colors duration-200 group-hover:text-navy">
                        {video.title}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="mt-3.5 h-px w-8 bg-champagne/50 transition-all duration-300 group-hover:w-12 group-hover:bg-champagne"
                      />
                      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                        {video.speaker}
                      </p>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Centered Video Lightbox / Modal Popup (Uploaded Video or YouTube) */}
      {activeVideo && (activeUploadedUrl || activeYoutubeId) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-lightbox-title"
          onClick={closeModal}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-midnight/85 p-4 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-4xl"
          >
            {/* Visible Close (X) Button */}
            <div className="mb-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  {activeVideo.speaker}
                </p>
                <h3
                  id="video-lightbox-title"
                  className="truncate font-serif text-base font-medium text-ivory sm:text-lg"
                >
                  {activeVideo.title}
                </h3>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label="Close video player"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-midnight/80 text-ivory transition-colors duration-200 hover:border-champagne hover:bg-champagne hover:text-midnight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-midnight"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Responsive 16:9 Autoplaying Video Player (Unmounts completely on close) */}
            <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-champagne/35 bg-black shadow-2xl">
              {activeUploadedUrl ? (
                <video
                  key={activeUploadedUrl}
                  src={activeUploadedUrl}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full bg-black object-contain"
                />
              ) : activeYoutubeId ? (
                <iframe
                  key={activeYoutubeId}
                  src={`https://www.youtube.com/embed/${activeYoutubeId}?autoplay=1&rel=0`}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full border-0"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
