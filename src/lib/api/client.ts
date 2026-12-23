import type {
  ActionResult,
  AdditionalTrackedMatch,
  CaseTrackApiResponse,
  CooperativeSocietyRow,
  CooperativeSocietyStatus,
  CourtCode,
  DashboardMetrics,
  DeletedRecordRow,
  DeletedRecordSourceTable,
  InquiryRow,
  InquiryStatus,
  LegalVideoRow,
  PaginatedResult,
  RlaCaseRow,
  SiteContentOverrideRow,
  SiteSettingsRow,
  TrackedCaseRow,
  AdminRole,
} from "@/types";
import type {
  AdminCreateInquiryInput,
  InquiryFormInput,
  LegalVideoInput,
  SiteSettingsInput,
  TrackedCaseAdminInput,
} from "@/lib/validations";
import type {
  BackupPreviewResponse,
  BackupRestoreResponse,
  ChambersBackupPayload,
} from "@/lib/backup/types";
import type { GalleryCategory, GalleryPhotoItem } from "@/config/gallery";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

const LEGACY_ADMIN_TOKEN_KEY = "rla_admin_token";
const LEGACY_MEMBER_TOKEN_KEY = "rla_member_token";
const CSRF_COOKIE_NAME = "rla_csrf_token";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly retryAfterSeconds?: number;
  readonly lockedUntil?: string;
  readonly remainingAttempts?: number;
  readonly passwordErrors?: string[];

  constructor(
    message: string,
    status: number,
    meta?: {
      code?: string;
      retryAfterSeconds?: number;
      lockedUntil?: string;
      remainingAttempts?: number;
      passwordErrors?: string[];
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = meta?.code;
    this.retryAfterSeconds = meta?.retryAfterSeconds;
    this.lockedUntil = meta?.lockedUntil;
    this.remainingAttempts = meta?.remainingAttempts;
    this.passwordErrors = meta?.passwordErrors;
  }
}

// Clear any legacy sessionStorage JWT keys immediately on module load
// (sessions now rely strictly on HttpOnly; Secure; SameSite=Strict cookies).
try {
  if (typeof window !== "undefined" && window.sessionStorage) {
    window.sessionStorage.removeItem(LEGACY_ADMIN_TOKEN_KEY);
    window.sessionStorage.removeItem(LEGACY_MEMBER_TOKEN_KEY);
  }
} catch {
  // Ignore restricted storage contexts
}

export interface AdminUserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
}

export interface AdminLiveLookupResult {
  found: boolean;
  saved: boolean;
  source: "live_court_portal" | "database_existing" | "not_found";
  reason: string;
  message: string;
  officialPortalUrl: string | null;
  parsedCaseNumber: string;
  parsedYear: string;
  record: TrackedCaseRow | null;
  additionalMatches?: AdditionalTrackedMatch[];
}

export interface RateLimitedActionMeta {
  retryAfterSeconds?: number;
  lockedUntil?: string;
  remainingAttempts?: number;
}

let inMemoryCsrfToken: string | null = null;
let csrfBootstrapPromise: Promise<string | null> | null = null;

function readCookieValue(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function getCurrentCsrfToken(): string | null {
  return readCookieValue(CSRF_COOKIE_NAME) || inMemoryCsrfToken;
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh) {
    const existing = getCurrentCsrfToken();
    if (existing && /^[a-f0-9]{64}$/.test(existing)) {
      return existing;
    }
  }
  if (csrfBootstrapPromise) {
    return csrfBootstrapPromise;
  }
  csrfBootstrapPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth.php?action=csrf`, {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { csrfToken?: string };
      if (data?.csrfToken) {
        inMemoryCsrfToken = data.csrfToken;
        return data.csrfToken;
      }
      return readCookieValue(CSRF_COOKIE_NAME);
    } catch {
      return null;
    } finally {
      csrfBootstrapPromise = null;
    }
  })();
  return csrfBootstrapPromise;
}

/**
 * Legacy compatibility no-ops (tokens are strictly stored in HttpOnly cookies, never JS storage).
 */
export function getStoredToken(_scope: "admin" | "member"): string | null {
  return null;
}

export function setStoredToken(_scope: "admin" | "member", _token: string | null): void {
  try {
    window.sessionStorage.removeItem(LEGACY_ADMIN_TOKEN_KEY);
    window.sessionStorage.removeItem(LEGACY_MEMBER_TOKEN_KEY);
  } catch {
    // Ignore
  }
}

async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    formData?: FormData;
    auth?: "admin" | "member";
    _csrfRetried?: boolean;
  } = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  };

  if (MUTATING_METHODS.has(method)) {
    const csrfToken = await ensureCsrfToken(Boolean(options._csrfRetried));
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
  }

  let fetchBody: BodyInit | undefined;
  if (options.formData) {
    fetchBody = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: fetchBody,
    credentials: "include",
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    if (res.ok) {
      throw new ApiError("Server returned an unexpected response.", res.status);
    }
    if (res.status === 504) {
      throw new ApiError(
        "The server timed out while contacting the live court portal (504). Please try again in a moment.",
        504
      );
    }
    if (res.status === 502 || res.status === 503) {
      throw new ApiError(
        `The server is temporarily unavailable (${res.status}). Please try again shortly.`,
        res.status
      );
    }
    throw new ApiError(`Server error (${res.status}). Please try again shortly.`, res.status);
  }

  if (!res.ok) {
    const errObj = parsed as {
      error?: string;
      message?: string;
      code?: string;
      retryAfterSeconds?: number;
      lockedUntil?: string;
      remainingAttempts?: number;
      passwordErrors?: string[];
    };

    // Transparent one-time retry if CSRF cookie was rotated in another tab
    if (
      res.status === 403 &&
      errObj.code === "CSRF_INVALID" &&
      MUTATING_METHODS.has(method) &&
      !options._csrfRetried
    ) {
      inMemoryCsrfToken = null;
      return requestJson<T>(path, { ...options, _csrfRetried: true });
    }

    const retryHeader = res.headers.get("Retry-After");
    const retryAfterSeconds =
      typeof errObj.retryAfterSeconds === "number"
        ? errObj.retryAfterSeconds
        : retryHeader && /^\d+$/.test(retryHeader)
          ? Number(retryHeader)
          : undefined;

    throw new ApiError(
      errObj.error || errObj.message || `Request failed (${res.status}).`,
      res.status,
      {
        code: errObj.code,
        retryAfterSeconds,
        lockedUntil: errObj.lockedUntil,
        remainingAttempts: errObj.remainingAttempts,
        passwordErrors: errObj.passwordErrors,
      }
    );
  }

  const parsedObj = parsed as {
    csrfToken?: string;
    data?: { csrfToken?: string };
  };
  const nextCsrf = parsedObj?.csrfToken ?? parsedObj?.data?.csrfToken;
  if (typeof nextCsrf === "string" && /^[a-f0-9]{64}$/.test(nextCsrf)) {
    inMemoryCsrfToken = nextCsrf;
  }

  return parsed as T;
}

// ============================================================================
// PUBLIC DATA & INTAKE API
// ============================================================================
export interface PublicBootstrapData {
  settings: SiteSettingsRow | null;
  overrides: SiteContentOverrideRow[];
  latestVideos: LegalVideoRow[];
}

export async function fetchPublicBootstrap(
  bustCache = false
): Promise<PublicBootstrapData> {
  const qs = bustCache
    ? `/content.php?resource=bootstrap&_t=${Date.now()}`
    : "/content.php?resource=bootstrap";
  const res = await requestJson<{ success: boolean; data: PublicBootstrapData }>(
    qs
  );
  return res.data;
}

export async function fetchPublicVideos(params: {
  search?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  result: PaginatedResult<LegalVideoRow>;
  categories: string[];
}> {
  const qs = new URLSearchParams({ resource: "videos" });
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.category?.trim()) qs.set("category", params.category.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const res = await requestJson<{
    success: boolean;
    data: PaginatedResult<LegalVideoRow>;
    categories: string[];
  }>(`/content.php?${qs.toString()}`);

  return {
    result: res.data,
    categories: res.categories ?? [],
  };
}

export async function fetchPublicGallery(): Promise<GalleryPhotoItem[]> {
  const res = await requestJson<{ success: boolean; data: GalleryPhotoItem[] }>(
    "/content.php?resource=gallery"
  );
  return res.data ?? [];
}

export async function fetchPublicSocieties(params?: {
  search?: string;
  division?: string;
  district?: string;
  tehsil?: string;
  status?: string;
}): Promise<{
  items: CooperativeSocietyRow[];
  divisions: string[];
  districts: string[];
}> {
  const qs = new URLSearchParams({ resource: "societies" });
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  if (params?.division?.trim()) qs.set("division", params.division.trim());
  if (params?.district?.trim()) qs.set("district", params.district.trim());
  if (params?.tehsil?.trim()) qs.set("tehsil", params.tehsil.trim());
  if (params?.status?.trim()) qs.set("status", params.status.trim());

  const res = await requestJson<{
    success: boolean;
    data: CooperativeSocietyRow[];
    divisions: string[];
    districts: string[];
  }>(`/content.php?${qs.toString()}`);

  return {
    items: Array.isArray(res.data) ? res.data : [],
    divisions: Array.isArray(res.divisions) ? res.divisions : [],
    districts: Array.isArray(res.districts) ? res.districts : [],
  };
}

export async function submitConsultationInquiry(
  values: InquiryFormInput
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    return await requestJson<{ success: boolean; message?: string; error?: string }>(
      "/consultations.php",
      {
        method: "POST",
        body: values,
      }
    );
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to submit consultation request.",
    };
  }
}

export async function trackCasePublic(input: {
  court: string;
  caseNumber: string;
  lhcList?: string;
}): Promise<CaseTrackApiResponse> {
  return requestJson<CaseTrackApiResponse>("/cases.php?action=track", {
    method: "POST",
    body: input,
    auth: "admin",
  });
}

// ============================================================================
// ADMIN AUTHENTICATION API
// ============================================================================
export async function fetchAdminSession(): Promise<{
  authenticated: boolean;
  user: AdminUserProfile | null;
  pendingInquiriesCount: number;
}> {
  return requestJson("/auth.php?action=me", { auth: "admin" });
}

export async function adminLoginApi(input: {
  email: string;
  password: string;
  redirectTo?: string;
}): Promise<
  ActionResult<{
    redirectUrl: string;
    user: AdminUserProfile;
    weakPasswordWarning?: boolean;
  }> &
    RateLimitedActionMeta
> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: {
        redirectUrl: string;
        user: AdminUserProfile;
        weakPasswordWarning?: boolean;
      };
    }>("/auth.php?action=login", {
      method: "POST",
      body: input,
    });
    return {
      success: true,
      data: {
        redirectUrl: res.data.redirectUrl,
        user: res.data.user,
        weakPasswordWarning: Boolean(res.data.weakPasswordWarning),
      },
    };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error: err instanceof Error ? err.message : "Invalid administrator credentials.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
      remainingAttempts: apiErr?.remainingAttempts,
    };
  }
}

export async function adminLogoutApi(): Promise<void> {
  try {
    await requestJson("/auth.php?action=logout", { method: "POST", auth: "admin" });
  } finally {
    setStoredToken("admin", null);
  }
}

export async function verifyAdminPasswordApi(
  password: string
): Promise<ActionResult & RateLimitedActionMeta> {
  try {
    await requestJson("/auth.php?action=verify-password", {
      method: "POST",
      body: { password },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error: err instanceof Error ? err.message : "Incorrect administrator password.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
    };
  }
}

export async function changeAdminPasswordApi(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ActionResult<{ message: string }> & RateLimitedActionMeta> {
  try {
    const res = await requestJson<{ success: boolean; message?: string }>(
      "/auth.php?action=change-password",
      {
        method: "POST",
        body: input,
        auth: "admin",
      }
    );
    return {
      success: true,
      data: {
        message: res.message || "Administrator password updated successfully.",
      },
    };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to update password.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
    };
  }
}

export async function requestPasswordResetApi(input: {
  email: string;
  scope: "admin" | "member";
}): Promise<ActionResult<{ message: string }> & RateLimitedActionMeta> {
  try {
    const res = await requestJson<{ success: boolean; message?: string }>(
      "/auth.php?action=forgot-password",
      {
        method: "POST",
        body: input,
      }
    );
    return {
      success: true,
      data: {
        message:
          res.message ||
          "If an active account matches that email, a password reset link has been sent.",
      },
    };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to process password reset request.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
    };
  }
}

export async function verifyResetTokenApi(token: string): Promise<{
  valid: boolean;
  scope?: "admin" | "member";
  maskedEmail?: string;
  expiresAt?: string | null;
  error?: string;
}> {
  try {
    const qs = new URLSearchParams({ action: "verify-reset-token", token });
    return await requestJson(`/auth.php?${qs.toString()}`);
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to verify password reset link.",
    };
  }
}

export async function completePasswordResetApi(input: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<
  ActionResult<{ message: string; redirectUrl: string; scope: "admin" | "member" }> &
    RateLimitedActionMeta
> {
  try {
    const res = await requestJson<{
      success: boolean;
      message?: string;
      redirectUrl?: string;
      scope?: "admin" | "member";
    }>("/auth.php?action=reset-password", {
      method: "POST",
      body: input,
    });
    return {
      success: true,
      data: {
        message: res.message || "Password reset successfully.",
        redirectUrl: res.redirectUrl || "/admin/login",
        scope: res.scope || "admin",
      },
    };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to reset password.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
    };
  }
}

// ============================================================================
// ADMIN DASHBOARD, RLA CASES, TRACKER, INQUIRIES, VIDEOS, DELETED, SETTINGS
// ============================================================================
export async function fetchAdminDashboard(): Promise<DashboardMetrics> {
  const res = await requestJson<{ success: boolean; data: DashboardMetrics }>(
    "/cases.php?action=dashboard",
    { auth: "admin" }
  );
  return res.data;
}

export async function fetchAdminRlaCases(params: {
  search?: string;
  date?: string;
  court?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ data: PaginatedResult<RlaCaseRow>; nextSerialNumber: number }> {
  const qs = new URLSearchParams({ resource: "rla" });
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.date?.trim()) qs.set("date", params.date.trim());
  if (params.court?.trim()) qs.set("court", params.court.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const res = await requestJson<{
    success: boolean;
    data: PaginatedResult<RlaCaseRow>;
    nextSerialNumber: number;
  }>(`/cases.php?${qs.toString()}`, { auth: "admin" });

  return { data: res.data, nextSerialNumber: res.nextSerialNumber ?? 1 };
}

export async function saveRlaCaseApi(formData: FormData): Promise<ActionResult<RlaCaseRow>> {
  try {
    const res = await requestJson<{ success: boolean; data: RlaCaseRow }>(
      "/cases.php?resource=rla",
      {
        method: "POST",
        formData,
        auth: "admin",
      }
    );
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to save RLA case.",
    };
  }
}

export async function toggleRlaCasePublishApi(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  try {
    await requestJson("/cases.php?resource=rla", {
      method: "PATCH",
      body: { id, isPublished },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update visibility state.",
    };
  }
}

export async function deleteRlaCaseApi(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    await requestJson("/cases.php?resource=rla", {
      method: "DELETE",
      body: { id, adminPassword },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete RLA case.",
    };
  }
}

export async function fetchAdminTrackedCases(params: {
  search?: string;
  court?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ data: PaginatedResult<TrackedCaseRow>; syncWorkerOnline: boolean }> {
  const qs = new URLSearchParams({ resource: "tracked" });
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.court && params.court !== "all") qs.set("court", params.court);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const res = await requestJson<{
    success: boolean;
    data: PaginatedResult<TrackedCaseRow>;
    syncWorkerOnline?: boolean;
  }>(`/cases.php?${qs.toString()}`, { auth: "admin" });

  return { data: res.data, syncWorkerOnline: Boolean(res.syncWorkerOnline) };
}

export async function lookupAndTrackCourtCaseApi(input: {
  courtCode: CourtCode;
  caseNumber: string;
  caseYear?: string;
  autoSave?: boolean;
}): Promise<ActionResult<AdminLiveLookupResult>> {
  try {
    const res = await requestJson<{ success: boolean; data: AdminLiveLookupResult }>(
      "/cases.php?resource=tracked&action=lookup",
      {
        method: "POST",
        body: input,
        auth: "admin",
      }
    );
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to query court portal.",
    };
  }
}

export async function saveTrackedCaseApi(
  input: TrackedCaseAdminInput
): Promise<ActionResult<TrackedCaseRow>> {
  try {
    const res = await requestJson<{ success: boolean; data: TrackedCaseRow }>(
      "/cases.php?resource=tracked",
      {
        method: "POST",
        body: input,
        auth: "admin",
      }
    );
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to save tracked case.",
    };
  }
}

export async function refreshTrackedCaseApi(
  id: string
): Promise<ActionResult<{ refreshedFromPortal: boolean; message: string }>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { refreshedFromPortal: boolean; message: string };
    }>("/cases.php?resource=tracked&action=refresh", {
      method: "POST",
      body: { id },
      auth: "admin",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to refresh tracked case.",
    };
  }
}

export async function deleteTrackedCaseApi(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    await requestJson("/cases.php?resource=tracked", {
      method: "DELETE",
      body: { id, adminPassword },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to delete tracked case.",
    };
  }
}

export async function fetchAdminInquiries(params: {
  search?: string;
  status?: InquiryStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<InquiryRow>> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const res = await requestJson<{ success: boolean; data: PaginatedResult<InquiryRow> }>(
    `/consultations.php${qs.toString() ? `?${qs.toString()}` : ""}`,
    { auth: "admin" }
  );
  return res.data;
}

export async function createInquiryApi(
  input: AdminCreateInquiryInput
): Promise<ActionResult<InquiryRow>> {
  try {
    const res = await requestJson<{ success: boolean; data: InquiryRow }>(
      "/consultations.php?action=create",
      {
        method: "POST",
        body: input,
        auth: "admin",
      }
    );
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save inquiry.",
    };
  }
}

export async function updateInquiryStatusApi(input: {
  id: string;
  status: InquiryStatus;
  internalNotes?: string;
}): Promise<ActionResult> {
  try {
    await requestJson("/consultations.php", {
      method: "PUT",
      body: input,
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update inquiry.",
    };
  }
}

export async function deleteInquiryApi(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    await requestJson("/consultations.php", {
      method: "DELETE",
      body: { id, adminPassword },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete inquiry.",
    };
  }
}

export async function fetchAdminVideos(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<LegalVideoRow>> {
  const qs = new URLSearchParams({ resource: "videos", scope: "admin" });
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const res = await requestJson<{ success: boolean; data: PaginatedResult<LegalVideoRow> }>(
    `/content.php?${qs.toString()}`,
    { auth: "admin" }
  );
  return res.data;
}

export async function uploadFileApi(
  file: File,
  type: "pdf" | "video" | "image"
): Promise<ActionResult<{ url: string; storagePath: string; size: number; mimeType: string }>> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    const res = await requestJson<{
      success: boolean;
      data: { url: string; storagePath: string; size: number; mimeType: string };
    }>("/upload.php", {
      method: "POST",
      formData,
      auth: "admin",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to upload file.",
    };
  }
}

export async function saveLegalVideoApi(
  input: LegalVideoInput
): Promise<ActionResult<LegalVideoRow>> {
  try {
    const res = await requestJson<{ success: boolean; data: LegalVideoRow }>(
      "/content.php?resource=videos",
      {
        method: "POST",
        body: input,
        auth: "admin",
      }
    );
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to save legal video.",
    };
  }
}

export async function deleteLegalVideoApi(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    await requestJson("/content.php?resource=videos", {
      method: "DELETE",
      body: { id, adminPassword },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to delete legal video.",
    };
  }
}

// ============================================================================
// ADMIN GALLERY CMS API
// ============================================================================
export interface AdminGalleryPhotoItem extends GalleryPhotoItem {
  sortOrder: number;
  isPublished: boolean;
}

export interface SaveGalleryPhotoInput {
  id?: string;
  title: string;
  subtitle?: string;
  category: GalleryCategory;
  src: string;
  objectPosition?: string;
  objectFit?: "cover" | "contain";
  aspect?: "landscape" | "portrait";
  sortOrder?: number;
  isPublished?: boolean;
}

export async function fetchAdminGallery(): Promise<AdminGalleryPhotoItem[]> {
  const res = await requestJson<{
    success: boolean;
    data: AdminGalleryPhotoItem[];
  }>("/content.php?resource=gallery&scope=admin", { auth: "admin" });
  return Array.isArray(res.data) ? res.data : [];
}

export async function saveGalleryPhotoApi(
  input: SaveGalleryPhotoInput
): Promise<ActionResult<AdminGalleryPhotoItem>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: AdminGalleryPhotoItem;
    }>("/content.php?resource=gallery", {
      method: input.id ? "PUT" : "POST",
      body: input,
      auth: "admin",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to save gallery photograph.",
    };
  }
}

export async function deleteGalleryPhotoApi(id: string): Promise<ActionResult> {
  try {
    await requestJson("/content.php?resource=gallery", {
      method: "DELETE",
      body: { id },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to delete gallery photograph.",
    };
  }
}

export async function fetchAdminDeletedRecords(params: {
  source?: DeletedRecordSourceTable | "all";
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<DeletedRecordRow>> {
  const qs = new URLSearchParams({ resource: "deleted" });
  if (params.source && params.source !== "all") qs.set("source", params.source);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  const res = await requestJson<{
    success: boolean;
    data: PaginatedResult<DeletedRecordRow>;
  }>(`/cases.php?${qs.toString()}`, { auth: "admin" });
  return res.data;
}

export async function restoreDeletedRecordApi(id: string): Promise<ActionResult> {
  try {
    await requestJson("/cases.php?resource=deleted&action=restore", {
      method: "POST",
      body: { id },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to restore record.",
    };
  }
}

export async function permanentlyDeleteRecordApi(
  id: string,
  adminPassword: string
): Promise<ActionResult> {
  try {
    await requestJson("/cases.php?resource=deleted", {
      method: "DELETE",
      body: { id, adminPassword },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to permanently delete record.",
    };
  }
}

export async function fetchAdminSiteSettings(): Promise<SiteSettingsRow | null> {
  const res = await requestJson<{ success: boolean; data: SiteSettingsRow | null }>(
    "/content.php?resource=settings&scope=admin",
    { auth: "admin" }
  );
  return res.data ?? null;
}

export async function updateSiteSettingsApi(
  input: SiteSettingsInput
): Promise<ActionResult> {
  try {
    await requestJson("/content.php?resource=settings", {
      method: "PUT",
      body: input,
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to save settings.",
    };
  }
}

// ============================================================================
// ADMIN COOPERATIVE SOCIETIES API
// ============================================================================
export interface SaveCooperativeSocietyInput {
  id?: string;
  serialNumber?: number;
  name: string;
  registrationNo?: string;
  division?: string;
  district?: string;
  tehsil?: string;
  address: string;
  societyStatus?: CooperativeSocietyStatus;
  notes?: string;
  isPublished?: boolean;
}

export async function fetchAdminSocieties(params?: {
  search?: string;
  division?: string;
  district?: string;
}): Promise<{
  items: CooperativeSocietyRow[];
  divisions: string[];
  districts: string[];
}> {
  const qs = new URLSearchParams({ resource: "societies", scope: "admin" });
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  if (params?.division?.trim()) qs.set("division", params.division.trim());
  if (params?.district?.trim()) qs.set("district", params.district.trim());

  const res = await requestJson<{
    success: boolean;
    data: CooperativeSocietyRow[];
    divisions: string[];
    districts: string[];
  }>(`/content.php?${qs.toString()}`, { auth: "admin" });

  return {
    items: Array.isArray(res.data) ? res.data : [],
    divisions: Array.isArray(res.divisions) ? res.divisions : [],
    districts: Array.isArray(res.districts) ? res.districts : [],
  };
}

export async function saveCooperativeSocietyApi(
  input: SaveCooperativeSocietyInput
): Promise<ActionResult<CooperativeSocietyRow>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: CooperativeSocietyRow;
    }>("/content.php?resource=societies", {
      method: input.id ? "PUT" : "POST",
      body: input,
      auth: "admin",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to save cooperative society.",
    };
  }
}

export async function bulkImportCooperativeSocietiesApi(
  items: SaveCooperativeSocietyInput[]
): Promise<ActionResult<{ inserted: number }>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { inserted: number };
    }>("/content.php?resource=societies&action=bulk", {
      method: "POST",
      body: { items },
      auth: "admin",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to import cooperative societies.",
    };
  }
}

export async function deleteCooperativeSocietyApi(
  id: string
): Promise<ActionResult> {
  try {
    await requestJson("/content.php?resource=societies", {
      method: "DELETE",
      body: { id },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to delete cooperative society.",
    };
  }
}

// ============================================================================
// ADMIN BACKUP & RESTORE API
// ============================================================================
export async function fetchBackupJsonPayload(): Promise<ChambersBackupPayload> {
  return requestJson<ChambersBackupPayload>("/backup.php?format=json", { auth: "admin" });
}

export async function downloadBackupBlob(format: "json" | "excel"): Promise<{
  blob: Blob;
  filename: string;
}> {
  const res = await fetch(
    `${API_BASE}/backup.php?format=${format}&download=1`,
    {
      method: "GET",
      headers: { "X-Requested-With": "XMLHttpRequest" },
      credentials: "include",
      cache: "no-store",
    }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error || `Failed to export ${format.toUpperCase()} backup.`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const ext = format === "excel" ? "xlsx" : "json";
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: match?.[1] ?? `rla-backup-${stamp}.${ext}`,
  };
}

export async function previewBackupUploadApi(file: File): Promise<BackupPreviewResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mode", "preview");
  return requestJson<BackupPreviewResponse>("/backup.php", {
    method: "POST",
    formData,
    auth: "admin",
  });
}

export async function restoreBackupUploadApi(file: File): Promise<BackupRestoreResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mode", "restore");
  return requestJson<BackupRestoreResponse>("/backup.php", {
    method: "POST",
    formData,
    auth: "admin",
  });
}

// ============================================================================
// MEMBER LIVE WEBSITE EDITOR API
// ============================================================================
export async function fetchMemberSessionApi(): Promise<{
  active: boolean;
  editor: { email: string; fullName: string; role: string } | null;
  overrides: SiteContentOverrideRow[] | null;
}> {
  return requestJson("/auth.php?action=member-session", { auth: "member" });
}

export async function memberLoginApi(input: {
  email: string;
  password: string;
  redirectTo?: string;
}): Promise<
  ActionResult<{ redirectUrl: string; weakPasswordWarning?: boolean }> &
    RateLimitedActionMeta
> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { redirectUrl: string; weakPasswordWarning?: boolean };
    }>("/auth.php?action=member-login", {
      method: "POST",
      body: input,
    });
    return {
      success: true,
      data: {
        redirectUrl: res.data.redirectUrl,
        weakPasswordWarning: Boolean(res.data.weakPasswordWarning),
      },
    };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error: err instanceof Error ? err.message : "Sign in failed.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
      remainingAttempts: apiErr?.remainingAttempts,
    };
  }
}

export async function changeMemberPasswordApi(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ActionResult<{ message: string }> & RateLimitedActionMeta> {
  try {
    const res = await requestJson<{ success: boolean; message?: string }>(
      "/auth.php?action=member-change-password",
      {
        method: "POST",
        body: input,
        auth: "member",
      }
    );
    return {
      success: true,
      data: {
        message: res.message || "DevOps editor password updated successfully.",
      },
    };
  } catch (err) {
    const apiErr = err instanceof ApiError ? err : null;
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to update password.",
      retryAfterSeconds: apiErr?.retryAfterSeconds,
      lockedUntil: apiErr?.lockedUntil,
    };
  }
}

export async function activateMemberSessionApi(
  redirectTo?: string
): Promise<ActionResult<{ redirectUrl: string }>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { redirectUrl: string };
    }>("/auth.php?action=member-activate", {
      method: "POST",
      body: { redirectTo },
      auth: "member",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to activate session.",
    };
  }
}

export async function memberLogoutApi(): Promise<ActionResult> {
  try {
    await requestJson("/auth.php?action=member-logout", {
      method: "POST",
      auth: "member",
    });
    return { success: true };
  } finally {
    setStoredToken("member", null);
  }
}

export async function saveSiteContentOverrideApi(input: {
  pagePath: string;
  blockKey: string;
  tagName: string;
  originalText: string;
  editedText: string;
}): Promise<
  ActionResult<{ override: SiteContentOverrideRow | null; deleted?: boolean }>
> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { override: SiteContentOverrideRow | null; deleted?: boolean };
    }>("/content.php?resource=overrides", {
      method: "POST",
      body: input,
      auth: "member",
    });
    return { success: true, data: res.data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to save text change.",
    };
  }
}

export async function deleteSiteContentOverrideApi(input: {
  pagePath: string;
  blockKey: string;
}): Promise<ActionResult> {
  try {
    await requestJson("/content.php?resource=overrides", {
      method: "DELETE",
      body: input,
      auth: "member",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to reset block.",
    };
  }
}

export async function resetPageContentOverridesApi(
  pagePath: string
): Promise<ActionResult> {
  try {
    await requestJson("/content.php?resource=overrides&action=reset-page", {
      method: "DELETE",
      body: { pagePath },
      auth: "member",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to reset page.",
    };
  }
}
