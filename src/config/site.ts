import type { ResolvedFirmConfig, SiteSettingsRow } from "@/types";

/**
 * Centralized editable configuration for Rehmat Law Associates.
 * IMPORTANT: No fabricated contact details, credentials, case statistics, or
 * registrations are hardcoded here. Verified firm details are supplied via
 * environment variables or updated live through the protected Admin CMS
 * (/admin/settings -> public.site_settings).
 */
function normalizeSiteUrl(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) return "http://localhost:3000";
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return "http://localhost:3000";
  }
}

export const DEFAULT_FIRM_CONFIG: ResolvedFirmConfig = {
  firmName: "Rehmat Law Associates",
  tagline: "Strategic Legal Counsel. Unwavering Commitment to Justice.",
  phone: process.env.NEXT_PUBLIC_FIRM_PHONE?.trim() || "",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || "",
  email: process.env.NEXT_PUBLIC_FIRM_EMAIL?.trim() || "",
  officeAddress:
    process.env.NEXT_PUBLIC_FIRM_ADDRESS?.trim() ||
    "Lahore, Punjab, Pakistan (Chamber address configurable via Admin Settings)",
  officeHours: "Monday – Saturday: 9:00 AM – 6:00 PM (PKT)",
  googleMapsEmbedUrl: process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL?.trim() || "",
  linkedinUrl: "",
  facebookUrl: "",
  xUrl: "",
  youtubeChannelUrl: "",
  seoDefaultTitle:
    "Rehmat Law Associates | Advocates & Corporate Legal Consultants in Lahore",
  seoDefaultDescription:
    "Rehmat Law Associates provides strategic legal representation, corporate and commercial advisory, constitutional litigation, civil and property disputes, and tax counsel in Lahore, Pakistan.",
  verificationNotice:
    "Office coordinates, court enrollment particulars, and published details are maintained through verified administrative configuration.",
  siteUrl: normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
};

export function mergeFirmConfig(
  dbSettings: SiteSettingsRow | null | undefined
): ResolvedFirmConfig {
  if (!dbSettings) {
    return DEFAULT_FIRM_CONFIG;
  }

  return {
    firmName: dbSettings.firm_name?.trim() || DEFAULT_FIRM_CONFIG.firmName,
    tagline: dbSettings.tagline?.trim() || DEFAULT_FIRM_CONFIG.tagline,
    phone: dbSettings.phone?.trim() || DEFAULT_FIRM_CONFIG.phone,
    whatsappNumber:
      dbSettings.whatsapp_number?.trim() || DEFAULT_FIRM_CONFIG.whatsappNumber,
    email: dbSettings.email?.trim() || DEFAULT_FIRM_CONFIG.email,
    officeAddress:
      dbSettings.office_address?.trim() || DEFAULT_FIRM_CONFIG.officeAddress,
    officeHours:
      dbSettings.office_hours?.trim() || DEFAULT_FIRM_CONFIG.officeHours,
    googleMapsEmbedUrl:
      dbSettings.google_maps_embed_url?.trim() ||
      DEFAULT_FIRM_CONFIG.googleMapsEmbedUrl,
    linkedinUrl: dbSettings.linkedin_url?.trim() || "",
    facebookUrl: dbSettings.facebook_url?.trim() || "",
    xUrl: dbSettings.x_url?.trim() || "",
    youtubeChannelUrl: dbSettings.youtube_channel_url?.trim() || "",
    seoDefaultTitle:
      dbSettings.seo_default_title?.trim() ||
      DEFAULT_FIRM_CONFIG.seoDefaultTitle,
    seoDefaultDescription:
      dbSettings.seo_default_description?.trim() ||
      DEFAULT_FIRM_CONFIG.seoDefaultDescription,
    verificationNotice:
      dbSettings.verification_notice?.trim() ||
      DEFAULT_FIRM_CONFIG.verificationNotice,
    siteUrl: DEFAULT_FIRM_CONFIG.siteUrl,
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
  { label: "Previous Cases", href: "/cases" },
  { label: "Legal Insights", href: "/videos" },
  { label: "Videos", href: "/#videos-section" },
  { label: "Case Tracking", href: "/track-case" },
  { label: "Contact", href: "/contact" },
] as const;

export const PUBLIC_HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About",
    children: [
      { label: "About Us", href: "/about" },
      { label: "Practice Areas", href: "/services" },
      { label: "Previous Cases", href: "/cases" },
      { label: "Legal Insights", href: "/videos" },
      { label: "Videos", href: "/#videos-section" },
    ],
  },
  { label: "Case Tracking", href: "/track-case" },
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
