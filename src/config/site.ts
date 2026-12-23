import type { ResolvedFirmConfig, SiteSettingsRow } from "@/types";
import { normalizeExternalUrl } from "@/lib/utils/sanitize";

export const CANONICAL_SITE_URL = "https://rehmatlawassociates.com";
export const DEFAULT_OG_IMAGE_PATH = "/images/hero-partners-uhd.jpg";
export const ANDROID_APK_DOWNLOAD_URL = "/app/Rehmat-Law-Associates.apk";
export const ANDROID_APK_FILENAME = "Rehmat-Law-Associates.apk";

function normalizeSiteUrl(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return CANONICAL_SITE_URL;
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (
      parsed.hostname.toLowerCase() === "www.rehmatlawassociates.com" ||
      parsed.hostname.toLowerCase() === "rehmatlawassociates.com"
    ) {
      return CANONICAL_SITE_URL;
    }
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return CANONICAL_SITE_URL;
  }
}

export const DEFAULT_FIRM_CONFIG: ResolvedFirmConfig = {
  firmName: "Rehmat Law Associates",
  tagline: "Strategic Legal Counsel. Unwavering Commitment to Justice.",
  phone: import.meta.env.VITE_FIRM_PHONE?.trim() || "",
  email: import.meta.env.VITE_FIRM_EMAIL?.trim() || "",
  officeAddress:
    import.meta.env.VITE_FIRM_ADDRESS?.trim() ||
    "Lahore, Punjab, Pakistan",
  officeHours: "Monday – Saturday: 9:00 AM – 6:00 PM (PKT)",
  googleMapsEmbedUrl: import.meta.env.VITE_GOOGLE_MAPS_EMBED_URL?.trim() || "",
  linkedinUrl: "",
  facebookUrl: "",
  xUrl: "",
  youtubeChannelUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  seoDefaultTitle:
    "Rehmat Law Associates | Corporate & Civil Lawyers Lahore",
  seoDefaultDescription:
    "Trusted advocates & corporate legal consultants in Lahore. High Court writs, civil, property, family & tax law. Book a confidential consultation today.",
  verificationNotice:
    "Advocates & Corporate Legal Consultants — Lahore High Court, Supreme Court of Pakistan & District Courts, Lahore.",
  siteUrl: normalizeSiteUrl(import.meta.env.VITE_SITE_URL),
};

export function mergeFirmConfig(
  dbSettings: SiteSettingsRow | null | undefined
): ResolvedFirmConfig {
  const liveSiteUrl = normalizeSiteUrl(import.meta.env.VITE_SITE_URL);
  if (!dbSettings) {
    return { ...DEFAULT_FIRM_CONFIG, siteUrl: liveSiteUrl };
  }

  return {
    firmName: dbSettings.firm_name?.trim() || DEFAULT_FIRM_CONFIG.firmName,
    tagline: dbSettings.tagline?.trim() || DEFAULT_FIRM_CONFIG.tagline,
    phone: dbSettings.phone?.trim() || DEFAULT_FIRM_CONFIG.phone,
    email: dbSettings.email?.trim() || DEFAULT_FIRM_CONFIG.email,
    officeAddress:
      dbSettings.office_address?.trim() || DEFAULT_FIRM_CONFIG.officeAddress,
    officeHours:
      dbSettings.office_hours?.trim() || DEFAULT_FIRM_CONFIG.officeHours,
    googleMapsEmbedUrl:
      dbSettings.google_maps_embed_url?.trim() ||
      DEFAULT_FIRM_CONFIG.googleMapsEmbedUrl,
    linkedinUrl: normalizeExternalUrl(dbSettings.linkedin_url),
    facebookUrl: normalizeExternalUrl(dbSettings.facebook_url),
    xUrl: normalizeExternalUrl(dbSettings.x_url),
    youtubeChannelUrl: normalizeExternalUrl(dbSettings.youtube_channel_url),
    instagramUrl: normalizeExternalUrl(dbSettings.instagram_url),
    tiktokUrl: normalizeExternalUrl(dbSettings.tiktok_url),
    seoDefaultTitle:
      dbSettings.seo_default_title?.trim() ||
      DEFAULT_FIRM_CONFIG.seoDefaultTitle,
    seoDefaultDescription:
      dbSettings.seo_default_description?.trim() ||
      DEFAULT_FIRM_CONFIG.seoDefaultDescription,
    verificationNotice:
      dbSettings.verification_notice?.trim() ||
      DEFAULT_FIRM_CONFIG.verificationNotice,
    siteUrl: liveSiteUrl,
  };
}

export interface NavLinkItem {
  readonly label: string;
  readonly href: string;
}

export type HeaderNavItem =
  | NavLinkItem
  | {
      readonly label: string;
      readonly children: readonly NavLinkItem[];
    };

export const PUBLIC_NAV_ITEMS: readonly NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Practice Areas", href: "/services" },
  { label: "AI Digital Chamber", href: "/ai-chamber" },
  { label: "Legal Insights", href: "/videos" },
  { label: "Cooperative Societies", href: "/cooperative-societies" },
  { label: "Downloads", href: "/downloads" },
  { label: "Case Tracking", href: "/track-case" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
] as const;

export const PUBLIC_HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About",
    children: [
      { label: "About Us", href: "/about" },
      { label: "Practice Areas", href: "/services" },
      { label: "AI Digital Chamber", href: "/ai-chamber" },
      { label: "Legal Insights", href: "/videos" },
      { label: "Cooperative Societies", href: "/cooperative-societies" },
    ],
  },
  { label: "Downloads", href: "/downloads" },
  { label: "Case Tracking", href: "/track-case" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
] as const;

export const REPRESENTATION_FORUMS = [
  {
    name: "Lahore High Court",
    subtitle: "Constitutional, Appellate & Commercial Jurisdiction",
  },
  {
    name: "Supreme Court of Pakistan",
    subtitle: "Appellate Advocacy & Constitutional Matters",
  },
  {
    name: "District & Sessions Courts Lahore",
    subtitle: "Civil, Property, Family & Criminal Trials",
  },
  {
    name: "FBR / ATIR",
    subtitle: "Taxation Appeals, Audits & Customs Disputes",
  },
  {
    name: "SECP",
    subtitle: "Corporate Governance, Filings & Regulatory Compliance",
  },
] as const;

export const LEGAL_VIDEO_CATEGORIES = [
  "Corporate & Commercial Law",
  "Constitutional & Writ Petitions",
  "Civil & Property Litigation",
  "Criminal Defense & Bail",
  "Family & Guardian Law",
  "Taxation & Customs",
  "Intellectual Property",
  "Regulatory & Compliance",
  "Legal Awareness",
] as const;
