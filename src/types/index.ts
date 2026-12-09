import type {
  CourtCode,
  InquiryRow,
  LegalVideoRow,
  PastCaseRow,
  SiteSettingsRow,
  TrackedCaseRow,
} from "./database";

export * from "./database";

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PracticeArea {
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  description: string;
  iconName:
    | "Building2"
    | "Landmark"
    | "Scale"
    | "Shield"
    | "Users"
    | "Receipt"
    | "FileCheck2"
    | "Briefcase"
    | "Home"
    | "MapPinned"
    | "UserCog"
    | "FilePenLine";
  legalScope: string[];
  clientRequirements: string[];
  relatedSlugs: string[];
}

export interface CourtDefinition {
  code: CourtCode;
  name: string;
  shortName: string;
  jurisdiction: string;
  portalUrlEnvKey: string;
  lookupEndpointEnvKey: string;
}

export interface AdditionalTrackedMatch {
  caseTitle: string;
  petitionerVsRespondent: string;
  benchJudge: string;
  hearingDate: string;
  caseStatus: string;
  location: string;
}

export interface CaseTrackApiResponse {
  found: boolean;
  source: "cache_fresh" | "live_court_portal" | "manual_fallback" | "stale_cache_fallback" | "not_found";
  liveVerificationAvailable: boolean;
  isManualRecord: boolean;
  cacheValidUntil: string | null;
  officialPortalUrl: string | null;
  notice: string;
  record: TrackedCaseRow | null;
  additionalMatches?: AdditionalTrackedMatch[];
}

export interface DashboardMetrics {
  totalInquiries: number;
  pendingInquiries: number;
  publishedCases: number;
  activeTrackedCases: number;
  publishedVideos: number;
  inquiryTrend: Array<{
    date: string;
    label: string;
    count: number;
  }>;
  recentInquiries: InquiryRow[];
  recentTrackedCases: TrackedCaseRow[];
}

export interface ResolvedFirmConfig {
  firmName: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  officeAddress: string;
  officeHours: string;
  googleMapsEmbedUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
  xUrl: string;
  youtubeChannelUrl: string;
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  verificationNotice: string;
  siteUrl: string;
}

export type PublicHomeData = {
  featuredCases: PastCaseRow[];
  latestVideos: LegalVideoRow[];
  settings: SiteSettingsRow | null;
};
