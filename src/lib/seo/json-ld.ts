import type { LegalVideoRow, ResolvedFirmConfig } from "@/types";
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from "@/lib/youtube";
import { PRACTICE_AREA_NAMES } from "@/config/practice-areas";

/**
 * Generates clean, verified JSON-LD structured data.
 * Only populates contact points, addresses, or social profiles when actually
 * configured — never emits fabricated office details or claims.
 */
export function buildOrganizationJsonLd(config: ResolvedFirmConfig) {
  const sameAs = [
    config.linkedinUrl,
    config.facebookUrl,
    config.xUrl,
    config.youtubeChannelUrl,
  ].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: config.firmName,
    url: config.siteUrl,
    description: config.seoDefaultDescription,
    ...(config.email ? { email: config.email } : {}),
    ...(config.phone ? { telephone: config.phone } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildLegalServiceJsonLd(config: ResolvedFirmConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "LegalService",
    name: config.firmName,
    url: config.siteUrl,
    description: config.seoDefaultDescription,
    areaServed: [
      { "@type": "City", name: "Lahore" },
      { "@type": "AdministrativeArea", name: "Punjab" },
      { "@type": "Country", name: "Pakistan" },
    ],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lahore",
      addressRegion: "Punjab",
      addressCountry: "PK",
      ...(config.officeAddress ? { streetAddress: config.officeAddress } : {}),
    },
    ...(config.phone ? { telephone: config.phone } : {}),
    ...(config.email ? { email: config.email } : {}),
    serviceType: PRACTICE_AREA_NAMES,
  };
}

export function buildWebSiteJsonLd(config: ResolvedFirmConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: config.firmName,
    url: config.siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${config.siteUrl}/cases?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  siteUrl: string,
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path === "/" ? "" : item.path}`,
    })),
  };
}

export function buildVideoObjectsJsonLd(videos: LegalVideoRow[], config: ResolvedFirmConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: videos.map((video, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "VideoObject",
        name: video.title,
        description:
          video.description ||
          `${video.title} — Legal insight published by ${config.firmName}.`,
        thumbnailUrl: [getYouTubeThumbnailUrl(video.youtube_video_id, "hqdefault")],
        uploadDate: video.created_at,
        embedUrl: getYouTubeEmbedUrl(video.youtube_video_id),
        publisher: {
          "@type": "Organization",
          name: config.firmName,
        },
      },
    })),
  };
}
