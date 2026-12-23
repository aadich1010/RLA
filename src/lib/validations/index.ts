import { z } from "zod";
import { extractYouTubeId } from "@/lib/youtube";
import {
  isSafeGoogleMapsEmbedUrl,
  normalizeExternalUrl,
} from "@/lib/utils/sanitize";
import {
  CASE_FOR_OPTIONS,
  COURT_CODES,
  COURT_NAME_LIST,
  TRACKER_FORUM_CODES,
} from "@/config/courts";

const isValidIsoDate = (val: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split("-").map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

const optionalIsoDateString = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine((val) => !val || isValidIsoDate(val), {
    message: "Please provide a valid date (YYYY-MM-DD).",
  })
  .transform((val) => (val && val.trim().length > 0 ? val.trim() : null));

const optionalTrimmedString = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null));

const optionalUrlString = z
  .string()
  .trim()
  .max(500)
  .optional()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val || val.trim() === "") return true;
      try {
        const parsed = new URL(val.trim());
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Please provide a valid http:// or https:// URL." }
  );

const optionalSocialUrlString = z
  .string()
  .trim()
  .max(500, "URL must not exceed 500 characters.")
  .optional()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val || val.trim() === "") return true;
      return normalizeExternalUrl(val) !== "";
    },
    { message: "Please enter a valid profile URL (e.g., https://facebook.com/yourpage)." }
  );

// ----------------------------------------------------------------------------
// 1. PUBLIC CONSULTATION INQUIRY SCHEMA (Includes honeypot spam field)
// ----------------------------------------------------------------------------
export const inquiryFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters).")
    .max(160, "Name must not exceed 160 characters."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid contact phone number.")
    .max(40, "Phone number is too long.")
    .regex(/^[+\d\s()-]{7,40}$/, "Phone number contains invalid characters."),
  email: z
    .string()
    .trim()
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  practiceArea: z
    .string()
    .trim()
    .max(120, "Practice area selection is invalid.")
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(10, "Please briefly describe your legal matter (at least 10 characters).")
    .max(5000, "Message must not exceed 5,000 characters."),
  // Honeypot field — real users leave this blank
  website: z.string().max(200).optional().or(z.literal("")),
});

export type InquiryFormInput = z.infer<typeof inquiryFormSchema>;

export const inquiryStatusUpdateSchema = z.object({
  id: z.string().uuid("Invalid inquiry identifier."),
  status: z.enum(["pending", "contacted", "closed"]),
  internalNotes: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const adminCreateInquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter the client's full name (at least 2 characters).")
    .max(160, "Name must not exceed 160 characters."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid contact phone number.")
    .max(40, "Phone number is too long.")
    .regex(/^[+\d\s()-]{7,40}$/, "Phone number contains invalid characters."),
  email: z
    .string()
    .trim()
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  practiceArea: z
    .string()
    .trim()
    .max(120, "Practice area selection is invalid.")
    .optional()
    .or(z.literal("")),
  status: z.enum(["pending", "contacted", "closed"]).default("pending"),
  message: z
    .string()
    .trim()
    .min(10, "Please describe the legal matter (at least 10 characters).")
    .max(5000, "Message must not exceed 5,000 characters."),
  internalNotes: z.string().trim().max(3000).optional().or(z.literal("")),
});

export type AdminCreateInquiryInput = z.input<typeof adminCreateInquirySchema>;

// ----------------------------------------------------------------------------
// 2. COURT CASE TRACKER LOOKUP SCHEMA (POST /api/track-case)
// ----------------------------------------------------------------------------
export const LHC_LIST_FILTER_VALUES = [
  "all",
  "urgent",
  "supplementary",
  "regular",
  "diary_objection",
  "last_hearing",
] as const;

export type LhcListFilterValue = (typeof LHC_LIST_FILTER_VALUES)[number];

export const trackCaseLookupSchema = z.object({
  court: z.enum(TRACKER_FORUM_CODES, {
    error: "Please select a supported court forum or RLA Cases.",
  }),
  caseNumber: z
    .string()
    .trim()
    .max(80, "Case number must not exceed 80 characters.")
    .refine(
      (val) => val.length === 0 || /^[A-Za-z0-9\s/.,#():-]+$/.test(val),
      "Case number may only contain letters, digits, spaces, hyphens, slashes, and dots."
    )
    .optional(),
  lhcList: z.enum(LHC_LIST_FILTER_VALUES).optional(),
});

export type TrackCaseLookupInput = z.infer<typeof trackCaseLookupSchema>;

// ----------------------------------------------------------------------------
// 3. ADMIN TRACKED CASE CRUD SCHEMA
// ----------------------------------------------------------------------------
export const trackedCaseAdminSchema = z.object({
  id: z.string().uuid().optional(),
  courtCode: z.enum(COURT_CODES),
  caseNumber: z
    .string()
    .trim()
    .min(1, "Case number is required.")
    .max(80)
    .regex(/^[A-Za-z0-9\s/.-]+$/, "Invalid characters in case number."),
  caseYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Year must be a 4-digit number."),
  caseTitle: optionalTrimmedString(300),
  petitionerVsRespondent: optionalTrimmedString(300),
  nextHearingDate: optionalTrimmedString(100),
  benchJudge: optionalTrimmedString(200),
  caseStatus: optionalTrimmedString(200),
  sourcePortalUrl: optionalUrlString,
  clerkNotes: optionalTrimmedString(2000),
});

export type TrackedCaseAdminInput = z.input<typeof trackedCaseAdminSchema>;

// ----------------------------------------------------------------------------
// 4. ADMIN RLA CASES CMS SCHEMA
// ----------------------------------------------------------------------------
export const rlaCaseSchema = z.object({
  id: z.string().uuid().optional(),
  caseNumber: optionalTrimmedString(120),
  petitionerName: optionalTrimmedString(140),
  respondentName: optionalTrimmedString(140),
  petitionerBold: z.boolean().default(false),
  respondentBold: z.boolean().default(false),
  referredByName: optionalTrimmedString(160),
  referredByPhone: optionalTrimmedString(40),
  courtName: z
    .string()
    .trim()
    .max(160)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) =>
        !val || (COURT_NAME_LIST as readonly string[]).includes(val),
      { message: "Please select a valid court from the dropdown list." }
    )
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  caseFor: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) =>
        !val || (CASE_FOR_OPTIONS as readonly string[]).includes(val),
      { message: "Please select a valid purpose from the dropdown list." }
    )
    .transform((val) =>
      val && val.trim().length > 0
        ? (val.trim() as (typeof CASE_FOR_OPTIONS)[number])
        : null
    ),
  previousHearingDate: optionalIsoDateString,
  previousHearingDates: z
    .array(
      z
        .string()
        .trim()
        .refine((val) => !val || isValidIsoDate(val), {
          message: "Please provide valid previous hearing dates (YYYY-MM-DD).",
        })
    )
    .max(200, "At most 200 previous hearing dates are allowed.")
    .optional()
    .default([])
    .transform((dates) => {
      const seen = new Set<string>();
      const clean: string[] = [];
      for (const item of dates) {
        const trimmed = item.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          clean.push(trimmed);
        }
      }
      return clean;
    }),
  currentHearingDate: optionalIsoDateString,
  nextHearingDate: optionalIsoDateString,
  location: optionalTrimmedString(200),
  year: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || /^\d{4}$/.test(val), {
      message: "Year must be a 4-digit year (e.g., 2026).",
    })
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  category: optionalTrimmedString(120),
  summary: optionalTrimmedString(4000),
  outcome: optionalTrimmedString(500),
  isPublished: z.boolean().default(true),
});

export type RlaCaseInput = z.input<typeof rlaCaseSchema>;

// ----------------------------------------------------------------------------
// 5. ADMIN LEGAL VIDEOS CMS SCHEMA
// ----------------------------------------------------------------------------
export const legalVideoSchema = z.object({
  id: z.string().uuid().optional(),
  title: z
    .string()
    .trim()
    .max(240, "Video title cannot exceed 240 characters.")
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val.trim() : "")),
  youtubeUrl: z
    .string()
    .trim()
    .max(500, "YouTube URL cannot exceed 500 characters.")
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || val.trim() === "" || extractYouTubeId(val) !== null,
      {
        message:
          "Please enter a valid YouTube URL (watch?v=, youtu.be/, embed/, shorts/, or youtube-nocookie.com), or leave it blank.",
      }
    )
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  videoUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  videoStoragePath: optionalTrimmedString(500),
  removeUploadedVideo: z.boolean().optional().default(false),
  category: optionalTrimmedString(120),
  description: optionalTrimmedString(3000),
  isPublished: z.boolean().default(true),
});

export type LegalVideoInput = z.input<typeof legalVideoSchema>;

// ----------------------------------------------------------------------------
// 6. ADMIN SITE SETTINGS SCHEMA
// ----------------------------------------------------------------------------
export const siteSettingsSchema = z.object({
  firmName: z.string().trim().min(2, "Firm name is required.").max(140),
  tagline: z.string().trim().min(5, "Tagline is required.").max(260),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .max(254)
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  officeAddress: z.string().trim().min(5, "Office address is required.").max(400),
  officeHours: z.string().trim().min(3, "Office hours are required.").max(160),
  googleMapsEmbedUrl: z
    .string()
    .trim()
    .max(1000, "Google Maps URL is too long.")
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || val.trim() === "" || isSafeGoogleMapsEmbedUrl(val),
      {
        message:
          "Please provide a valid https://www.google.com/maps/embed URL.",
      }
    ),
  linkedinUrl: optionalSocialUrlString,
  facebookUrl: optionalSocialUrlString,
  xUrl: optionalSocialUrlString,
  youtubeChannelUrl: optionalSocialUrlString,
  instagramUrl: optionalSocialUrlString,
  tiktokUrl: optionalSocialUrlString,
  seoDefaultTitle: z.string().trim().min(5).max(160),
  seoDefaultDescription: z.string().trim().min(20).max(320),
  verificationNotice: z.string().trim().max(400).optional().or(z.literal("")),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

// ----------------------------------------------------------------------------
// 7. ADMIN LOGIN SCHEMA (Supports administrator email or bare username)
// ----------------------------------------------------------------------------
export const DEFAULT_ADMIN_EMAIL_DOMAIN = "rehmatlaw.pk";

export function resolveAdminLoginEmail(identifier: string): string {
  const trimmed = identifier.trim().toLowerCase();
  if (!trimmed) return "";
  return trimmed.includes("@")
    ? trimmed
    : `${trimmed}@${DEFAULT_ADMIN_EMAIL_DOMAIN}`;
}

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter your administrator username or email address.")
    .max(254, "Administrator identifier is too long.")
    .refine(
      (val) => {
        const lower = val.toLowerCase();
        if (lower.includes("@")) {
          return z.string().email().safeParse(lower).success;
        }
        return /^[a-z0-9._-]{3,64}$/.test(lower);
      },
      {
        message:
          "Enter a valid administrator username (e.g., superadmin) or email address.",
      }
    ),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

// ----------------------------------------------------------------------------
// 8. MEMBER LOGIN & LIVE CONTENT EDITOR SCHEMAS
// ----------------------------------------------------------------------------
export const memberLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter your Admin username or email address.")
    .max(254, "Username or email is too long.")
    .refine(
      (val) => {
        const lower = val.toLowerCase();
        if (lower.includes("@")) {
          return z.string().email().safeParse(lower).success;
        }
        return /^[a-z0-9._-]{3,64}$/.test(lower);
      },
      {
        message: "Enter a valid username (e.g., Admin) or email address.",
      }
    ),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export type MemberLoginInput = z.infer<typeof memberLoginSchema>;

export const siteContentOverrideSchema = z.object({
  pagePath: z
    .string()
    .trim()
    .min(1, "Page path is required.")
    .max(200, "Page path is too long.")
    .refine(
      (val) => val === "__global__" || (val.startsWith("/") && !val.startsWith("//")),
      { message: "Invalid page path." }
    ),
  blockKey: z
    .string()
    .trim()
    .min(1, "Content key is required.")
    .max(400, "Content key is too long."),
  tagName: z.string().trim().min(1).max(40).default("text"),
  originalText: z.string().max(10000, "Original text is too long."),
  editedText: z.string().max(10000, "Edited text cannot exceed 10,000 characters."),
});

export type SiteContentOverrideInput = z.infer<typeof siteContentOverrideSchema>;

export const deleteSiteContentOverrideSchema = z.object({
  pagePath: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine(
      (val) => val === "__global__" || (val.startsWith("/") && !val.startsWith("//")),
      { message: "Invalid page path." }
    ),
  blockKey: z.string().trim().min(1).max(400),
});

export const resetPageContentOverridesSchema = z.object({
  pagePath: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine(
      (val) => val === "__global__" || (val.startsWith("/") && !val.startsWith("//")),
      { message: "Invalid page path." }
    ),
});

// ----------------------------------------------------------------------------
// 9. ENTERPRISE STRONG PASSWORD & PASSWORD RESET / CHANGE SCHEMAS
// ----------------------------------------------------------------------------
export interface PasswordStrengthCheck {
  id: string;
  label: string;
  passed: boolean;
}

export function getPasswordStrengthChecks(password: string): PasswordStrengthCheck[] {
  return [
    {
      id: "length",
      label: "At least 8 characters (max 72)",
      passed: password.length >= 8 && password.length <= 72,
    },
    {
      id: "upper",
      label: "One uppercase letter (A-Z)",
      passed: /[A-Z]/.test(password),
    },
    {
      id: "lower",
      label: "One lowercase letter (a-z)",
      passed: /[a-z]/.test(password),
    },
    {
      id: "number",
      label: "One number (0-9)",
      passed: /[0-9]/.test(password),
    },
    {
      id: "special",
      label: "One special character (!@#$%^&*)",
      passed: /[^A-Za-z0-9\s]/.test(password),
    },
  ];
}

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(72, "Password must not exceed 72 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter (A-Z).")
  .regex(/[a-z]/, "Password must include at least one lowercase letter (a-z).")
  .regex(/[0-9]/, "Password must include at least one number (0-9).")
  .regex(
    /[^A-Za-z0-9\s]/,
    "Password must include at least one special character (e.g., !@#$%^&*)."
  );

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter your account username or email address.")
    .max(254, "Account identifier is too long.")
    .refine(
      (val) => {
        const lower = val.toLowerCase();
        if (lower.includes("@")) {
          return z.string().email().safeParse(lower).success;
        }
        return /^[a-z0-9._-]{3,64}$/.test(lower);
      },
      { message: "Enter a valid username or email address." }
    ),
  scope: z.enum(["admin", "member"]),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Please enter your current password.")
      .max(128, "Password is too long."),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
