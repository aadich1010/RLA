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
import type { GalleryPhotoItem } from "@/config/gallery";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

const ADMIN_TOKEN_KEY = "rla_admin_token";
const MEMBER_TOKEN_KEY = "rla_member_token";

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

export function getStoredToken(scope: "admin" | "member"): string | null {
  try {
    return window.sessionStorage.getItem(
      scope === "admin" ? ADMIN_TOKEN_KEY : MEMBER_TOKEN_KEY
    );
  } catch {
    return null;
  }
}

export function setStoredToken(scope: "admin" | "member", token: string | null): void {
  try {
    const key = scope === "admin" ? ADMIN_TOKEN_KEY : MEMBER_TOKEN_KEY;
    if (token) {
      window.sessionStorage.setItem(key, token);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage restriction errors; HttpOnly cookie remains active
  }
}

function authHeaders(scope?: "admin" | "member"): Record<string, string> {
  if (!scope) return {};
  const token = getStoredToken(scope);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    formData?: FormData;
    auth?: "admin" | "member";
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...authHeaders(options.auth),
  };

  let fetchBody: BodyInit | undefined;
  if (options.formData) {
    fetchBody = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? "GET",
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
    throw new Error(
      res.ok
        ? "Server returned an unexpected response."
        : `Server error (${res.status}). Check PHP API deployment.`
    );
  }

  if (!res.ok) {
    const errObj = parsed as { error?: string; message?: string };
    throw new Error(errObj.error || errObj.message || `Request failed (${res.status}).`);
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

export async function fetchPublicBootstrap(): Promise<PublicBootstrapData> {
  const res = await requestJson<{ success: boolean; data: PublicBootstrapData }>(
    "/content.php?resource=bootstrap"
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
}): Promise<ActionResult<{ redirectUrl: string; user: AdminUserProfile }>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { token: string; redirectUrl: string; user: AdminUserProfile };
    }>("/auth.php?action=login", {
      method: "POST",
      body: input,
    });
    if (res.data?.token) {
      setStoredToken("admin", res.data.token);
    }
    return {
      success: true,
      data: { redirectUrl: res.data.redirectUrl, user: res.data.user },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Invalid administrator credentials.",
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

export async function verifyAdminPasswordApi(password: string): Promise<ActionResult> {
  try {
    await requestJson("/auth.php?action=verify-password", {
      method: "POST",
      body: { password },
      auth: "admin",
    });
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Incorrect administrator password.",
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
      headers: authHeaders("admin"),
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
}): Promise<ActionResult<{ redirectUrl: string }>> {
  try {
    const res = await requestJson<{
      success: boolean;
      data: { token: string; redirectUrl: string };
    }>("/auth.php?action=member-login", {
      method: "POST",
      body: input,
    });
    if (res.data?.token) {
      setStoredToken("member", res.data.token);
    }
    return { success: true, data: { redirectUrl: res.data.redirectUrl } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Sign in failed.",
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
