import type { LegalVideoRow, ResolvedFirmConfig } from "@/types";
import { CANONICAL_SITE_URL, DEFAULT_OG_IMAGE_PATH } from "@/config/site";
import { PRACTICE_AREAS, PRACTICE_AREA_NAMES } from "@/config/practice-areas";
import { TEAM_MEMBERS } from "@/config/team";
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  isValidYouTubeId,
} from "@/lib/youtube";
import { isSafeHttpUrl } from "@/lib/utils/sanitize";

function normalizePkTelephone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, "");
  if (!digits) return null;
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("0") && digits.length >= 10) {
    return `+92-${digits.slice(1, 4)}-${digits.slice(4)}`;
  }
  if (digits.startsWith("92") && digits.length >= 11) {
    return `+${digits}`;
  }
  return raw.trim();
}

function resolveVerifiedStreetAddress(rawAddress: string | null | undefined): string | null {
  const trimmed = rawAddress?.trim() || "";
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes("pending verification") ||
    lower.includes("configurable via admin settings")
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Generates unified LegalService + LocalBusiness JSON-LD structured data
 * using verified contact coordinates, partners, and practice areas from the codebase.
 */
export function buildLegalServiceJsonLd(config: ResolvedFirmConfig) {
  const siteUrl = (config.siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  const leadership = TEAM_MEMBERS.filter((m) => m.tier === "leadership");
  const seniorPartner = leadership[0];
  const managingPartner = leadership[1];

  const primaryPhone =
    normalizePkTelephone(config.phone) ||
    normalizePkTelephone(seniorPartner?.phone) ||
    "+92-300-4580897";
  const primaryEmail =
    config.email?.trim() ||
    seniorPartner?.email?.trim() ||
    "javediqbalm591@gmail.com";
  const verifiedStreet = resolveVerifiedStreetAddress(config.officeAddress);

  const sameAs = [
    config.linkedinUrl,
    config.facebookUrl,
    config.xUrl,
    config.youtubeChannelUrl,
    config.instagramUrl,
    config.tiktokUrl,
  ].filter(Boolean);

  const contactPoints: Array<Record<string, unknown>> = [];
  if (config.phone?.trim()) {
    contactPoints.push({
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: normalizePkTelephone(config.phone) ?? config.phone.trim(),
      ...(config.email?.trim() ? { email: config.email.trim() } : {}),
      areaServed: "PK",
      availableLanguage: ["English", "Urdu"],
    });
  }
  if (seniorPartner?.phone) {
    contactPoints.push({
      "@type": "ContactPoint",
      contactType: "legal consultation",
      name: `${seniorPartner.name} (${seniorPartner.designation})`,
      telephone: normalizePkTelephone(seniorPartner.phone) ?? seniorPartner.phone,
      ...(seniorPartner.email ? { email: seniorPartner.email } : {}),
      areaServed: "PK",
      availableLanguage: ["English", "Urdu"],
    });
  }
  if (managingPartner?.phone) {
    contactPoints.push({
      "@type": "ContactPoint",
      contactType: "corporate advisory",
      name: `${managingPartner.name} (${managingPartner.designation})`,
      telephone: normalizePkTelephone(managingPartner.phone) ?? managingPartner.phone,
      ...(managingPartner.email ? { email: managingPartner.email } : {}),
      areaServed: "PK",
      availableLanguage: ["English", "Urdu"],
    });
  }

  return {
    "@context": "https://schema.org",
    "@type": ["LegalService", "LocalBusiness"],
    "@id": `${siteUrl}/#legalservice`,
    name: config.firmName || "Rehmat Law Associates",
    alternateName: "Rehmat Law Associates — Advocates & Corporate Legal Consultants",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: `${siteUrl}/icons/icon-512.png`,
      width: 512,
      height: 512,
    },
    image: {
      "@type": "ImageObject",
      url: `${siteUrl}${DEFAULT_OG_IMAGE_PATH}`,
      width: 2560,
      height: 1428,
    },
    description:
      "Trusted advocates & corporate legal consultants in Lahore, Pakistan providing High Court constitutional writs, corporate law, civil & property litigation, criminal defense, family law, FBR taxation, and cooperative housing societies counsel.",
    telephone: primaryPhone,
    email: primaryEmail,
    priceRange: "$$",
    currenciesAccepted: "PKR",
    address: {
      "@type": "PostalAddress",
      ...(verifiedStreet ? { streetAddress: verifiedStreet } : {}),
      addressLocality: "Lahore",
      addressRegion: "Punjab",
      addressCountry: "PK",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 31.5497,
      longitude: 74.3436,
    },
    areaServed: "Lahore, Punjab, Pakistan",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "09:00",
        closes: "18:00",
      },
    ],
    knowsAbout: [
      ...PRACTICE_AREA_NAMES,
      "Lahore High Court Advocacy",
      "Supreme Court of Pakistan Advocacy",
      "SECP Corporate Compliance",
      "FBR & ATIR Tax Representation",
      "Contract Drafting & Vetting",
    ],
    serviceType: PRACTICE_AREA_NAMES,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Legal Practice Areas & Services",
      itemListElement: PRACTICE_AREAS.map((area, idx) => ({
        "@type": "Offer",
        position: idx + 1,
        itemOffered: {
          "@type": "Service",
          name: area.title,
          description: area.summary,
          url: `${siteUrl}/services#${area.slug}`,
          areaServed: "Lahore, Punjab, Pakistan",
        },
      })),
    },
    founder: leadership.map((partner) => ({
      "@type": "Person",
      name: partner.name,
      jobTitle: partner.designation,
      ...(partner.phone
        ? { telephone: normalizePkTelephone(partner.phone) ?? partner.phone }
        : {}),
      ...(partner.email ? { email: partner.email } : {}),
      ...(partner.photo ? { image: `${siteUrl}${partner.photo}` } : {}),
      worksFor: { "@id": `${siteUrl}/#legalservice` },
    })),
    contactPoint: contactPoints,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildWebSiteJsonLd(config: ResolvedFirmConfig) {
  const siteUrl = (config.siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: config.firmName || "Rehmat Law Associates",
    url: `${siteUrl}/`,
    inLanguage: "en-PK",
    publisher: {
      "@id": `${siteUrl}/#legalservice`,
    },
  };
}

export function buildBreadcrumbJsonLd(
  siteUrl: string,
  items: Array<{ name: string; path: string }>
) {
  const base = (siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? `${base}/` : `${base}${item.path}`,
    })),
  };
}

export function buildFaqPageJsonLd(
  faqs: ReadonlyArray<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildVideoObjectsJsonLd(
  videos: LegalVideoRow[],
  config: ResolvedFirmConfig
) {
  const siteUrl = (config.siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Legal Insights & Video Briefings — Rehmat Law Associates Lahore",
    itemListElement: videos.map((video, index) => {
      const validYtId = isValidYouTubeId(video.youtube_video_id)
        ? video.youtube_video_id
        : null;
      const uploadedUrl = isSafeHttpUrl(video.video_url) ? video.video_url : null;
      const displayTitle = video.title?.trim() || "Legal Insight Video";

      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "VideoObject",
          name: displayTitle,
          description:
            video.description ||
            `${displayTitle} — Legal insight published by ${config.firmName} in Lahore, Pakistan.`,
          ...(validYtId
            ? {
                thumbnailUrl: [getYouTubeThumbnailUrl(validYtId, "hqdefault")],
                embedUrl: getYouTubeEmbedUrl(validYtId),
              }
            : {}),
          ...(uploadedUrl ? { contentUrl: uploadedUrl } : {}),
          uploadDate: video.created_at,
          publisher: {
            "@type": "Organization",
            "@id": `${siteUrl}/#legalservice`,
            name: config.firmName,
          },
        },
      };
    }),
  };
}
