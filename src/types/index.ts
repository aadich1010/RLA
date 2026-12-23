import type {
  CaseForOption,
  CourtCode,
  InquiryRow,
  LegalVideoRow,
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

export type TrackerForumCode = CourtCode | "RLA_CASES";

export interface AdditionalTrackedMatch {
  caseTitle: string;
  petitionerVsRespondent: string;
  benchJudge: string;
  hearingDate: string;
  caseStatus: string;
  location: string;
}

export interface TrackedCaseListItem {
  id: string;
  recordKind: "rla_case" | "tracked_case";
  serialNumber: number | null;
  courtCode: CourtCode | null;
  courtName: string;
  caseNumber: string | null;
  caseYear: string | null;
  caseTitle: string;
  petitionerName?: string | null;
  respondentName?: string | null;
  petitionerBold?: boolean;
  respondentBold?: boolean;
  petitionerVsRespondent: string | null;
  previousHearingDate: string | null;
  previousHearingDates?: string[];
  currentHearingDate: string | null;
  nextHearingDate: string | null;
  caseFor: CaseForOption | null;
  location: string | null;
  benchJudge: string | null;
  caseStatus: string | null;
  category: string | null;
  summary: string | null;
  outcome: string | null;
  clerkNotes: string | null;
  pdfUrl: string | null;
  isPublished?: boolean;
  sourceType: "rla_docket" | "court_portal" | "manual";
  sourcePortalUrl: string | null;
  lastSyncedAt: string | null;
  updatedAt: string;
}

export interface CaseTrackApiResponse {
  found: boolean;
  mode: "single" | "list";
  forumLabel: string;
  source:
    | "cache_fresh"
    | "live_court_portal"
    | "manual_fallback"
    | "stale_cache_fallback"
    | "rla_docket"
    | "court_list"
    | "not_found";
  liveVerificationAvailable: boolean;
  liveFailureReason?: string | null;
  isManualRecord: boolean;
  cacheValidUntil: string | null;
  officialPortalUrl: string | null;
  notice: string;
  record: TrackedCaseRow | null;
  detailItem?: TrackedCaseListItem | null;
  records?: TrackedCaseListItem[];
  totalCount?: number;
  additionalMatches?: AdditionalTrackedMatch[];
}

export interface DashboardMetrics {
  totalInquiries: number;
  pendingInquiries: number;
  totalRlaCases: number;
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
  email: string;
  officeAddress: string;
  officeHours: string;
  googleMapsEmbedUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
  xUrl: string;
  youtubeChannelUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  seoDefaultTitle: string;
  seoDefaultDescription: string;
  verificationNotice: string;
  siteUrl: string;
}

export type PublicHomeData = {
  latestVideos: LegalVideoRow[];
  settings: SiteSettingsRow | null;
};
