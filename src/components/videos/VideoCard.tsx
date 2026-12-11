"use client";

import { useState } from "react";
import Image from "next/image";
import { Play, ExternalLink, Calendar } from "lucide-react";
import type { LegalVideoRow } from "@/types";
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  isValidYouTubeId,
} from "@/lib/youtube";
import { formatShortDate } from "@/lib/utils/format";

interface VideoCardProps {
  video: LegalVideoRow;
}

export function VideoCard({ video }: VideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  const validId = isValidYouTubeId(video.youtube_video_id)
    ? video.youtube_video_id
    : null;

  const thumbnailUrl = validId ? getYouTubeThumbnailUrl(validId, "hqdefault") : "";
  const embedUrl = validId ? `${getYouTubeEmbedUrl(validId)}&autoplay=1` : null;
  const watchUrl = validId ? getYouTubeWatchUrl(validId) : video.youtube_url;

  return (
    <article className="surface-card flex flex-col overflow-hidden hover:-translate-y-0.5 hover:border-champagne hover:shadow-editorial-lg">
      {/* Lazy-Loaded Privacy-Enhanced Video Frame */}
      <div className="relative aspect-video w-full overflow-hidden bg-midnight">
        {isPlaying && embedUrl ? (
          <iframe
            src={embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => validId && setIsPlaying(true)}
            aria-label={`Play legal insight video: ${video.title}`}
            className="group relative block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-champagne"
          >
            {thumbnailUrl ? (
              <Image
                src={thumbnailUrl}
                alt={video.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-navy text-ivory/40">
                Video Preview
              </div>
            )}
            <div className="absolute inset-0 bg-midnight/35 transition-colors group-hover:bg-midnight/20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/70 bg-midnight/85 text-champagne shadow-lg transition-transform duration-200 group-hover:scale-105 group-hover:bg-champagne group-hover:text-midnight">
                <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
              </span>
            </div>
          </button>
        )}
      </div>

      {/* Editorial Body */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {video.category && (
              <span className="rounded-sm border border-champagne/35 bg-ivory px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-midnight">
                {video.category}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-data text-xs text-mutedslate">
              <Calendar className="h-3 w-3 text-champagne" aria-hidden="true" />
              {formatShortDate(video.created_at)}
            </span>
          </div>

          <h3 className="font-serif text-lg font-medium leading-snug text-midnight">
            {video.title}
          </h3>

          {video.description && (
            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-mutedslate">
              {video.description}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-midnight/10 pt-4">
          {!isPlaying && validId ? (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-midnight transition-colors hover:text-champagne"
            >
              Watch Briefing
            </button>
          ) : (
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-champagne">
              Now Playing
            </span>
          )}

          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-mutedslate transition-colors hover:text-midnight"
          >
            YouTube
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </article>
  );
}
