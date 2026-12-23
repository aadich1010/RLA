/**
 * Strips control characters and trims excessive whitespace from text inputs.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

/**
 * Validates that a URL is either a safe site-relative path (e.g. /uploads/...)
 * or an external https:// / http:// URL, rejecting javascript:, data:, or protocol-relative //.
 */
export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Normalizes an external social/profile URL entered by an admin.
 * Automatically prepends `https://` when the protocol is omitted (e.g. `www.facebook.com/...`),
 * rejects unsafe schemes (`javascript:`, `data:`, etc.), and returns "" if empty or invalid.
 */
export function normalizeExternalUrl(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Reject protocol-relative or whitespace-containing invalid inputs
  if (trimmed.startsWith("//") || /\s/.test(trimmed)) {
    return "";
  }

  // If a scheme is already present, only permit http:// or https://
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  const candidate = schemeMatch ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

/**
 * Validates that a Google Maps embed iframe URL genuinely belongs to Google Maps.
 */
export function isSafeGoogleMapsEmbedUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      (host === "www.google.com" || host === "maps.google.com" || host === "google.com") &&
      (parsed.pathname.startsWith("/maps/embed") || parsed.pathname.startsWith("/maps"))
    );
  } catch {
    return false;
  }
}

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Validates uploaded PDF binary content on the server:
 * - Enforces maximum size (10 MB)
 * - Verifies MIME type and .pdf extension
 * - Checks exact PDF header signature (%PDF-) to reject spoofed uploads
 */
export async function validatePdfUpload(
  file: File
): Promise<{ valid: true; buffer: ArrayBuffer } | { valid: false; error: string }> {
  if (!file || file.size === 0) {
    return { valid: false, error: "Uploaded PDF file is empty." };
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: "PDF file exceeds the maximum allowed size of 10 MB.",
    };
  }

  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".pdf")) {
    return {
      valid: false,
      error: "Only .pdf document files are permitted.",
    };
  }

  if (file.type && file.type !== "application/pdf" && file.type !== "application/octet-stream") {
    return {
      valid: false,
      error: "Invalid document MIME type. Please upload a valid PDF.",
    };
  }

  const buffer = await file.arrayBuffer();
  const headerBytes = new Uint8Array(buffer.slice(0, 5));
  const signature = String.fromCharCode(...headerBytes);

  if (signature !== "%PDF-") {
    return {
      valid: false,
      error: "File content failed PDF binary signature verification.",
    };
  }

  return { valid: true, buffer };
}

/**
 * Builds a clean, collision-resistant storage path inside the case-documents bucket
 * using cryptographically secure randomness.
 */
export function buildSafePdfStoragePath(originalName: string): string {
  const stem = originalName
    .replace(/\.pdf$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  let uniqueSuffix: string;
  if (typeof globalThis.crypto?.randomUUID === "function") {
    uniqueSuffix = globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  } else {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    uniqueSuffix = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  return `judgments/${stem || "case-document"}-${Date.now()}-${uniqueSuffix}.pdf`;
}

export const LEGAL_VIDEOS_BUCKET = "legal-videos";
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_VIDEO_EXTENSIONS = [
  "mp4",
  "webm",
  "mov",
  "ogg",
  "m4v",
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/ogg",
] as const;

const EXTENSION_TO_VIDEO_MIME: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogg: "video/ogg",
};

/**
 * Extracts and validates the file extension for direct video uploads.
 */
export function getAllowedVideoExtension(fileName: string): string | null {
  const match = fileName.trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  if (!match || !match[1]) return null;
  return (ALLOWED_VIDEO_EXTENSIONS as readonly string[]).includes(match[1])
    ? match[1]
    : null;
}

/**
 * Maps a selected video file to an allowed bucket MIME type so browsers
 * that report empty MIME types or video/x-m4v still upload reliably.
 */
export function resolveVideoContentType(file: File): string | null {
  const ext = getAllowedVideoExtension(file.name);
  if (!ext) return null;

  if (
    file.type &&
    (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return file.type;
  }

  return EXTENSION_TO_VIDEO_MIME[ext] ?? null;
}

/**
 * Validates a video file on the client before direct Supabase Storage upload.
 */
export function validateVideoFileSelection(
  file: File
): { valid: true; contentType: string; extension: string } | { valid: false; error: string } {
  if (!file || file.size === 0) {
    return { valid: false, error: "Selected video file is empty." };
  }

  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: "Video file exceeds the maximum allowed size of 50 MB.",
    };
  }

  const extension = getAllowedVideoExtension(file.name);
  if (!extension) {
    return {
      valid: false,
      error: "Only MP4, WebM, MOV, OGG, or M4V video files are supported.",
    };
  }

  const contentType = resolveVideoContentType(file);
  if (!contentType) {
    return {
      valid: false,
      error: "Unsupported video file format.",
    };
  }

  return { valid: true, contentType, extension };
}

/**
 * Builds a clean, collision-resistant storage path inside the legal-videos bucket.
 */
export function buildSafeVideoStoragePath(originalName: string): string {
  const ext = getAllowedVideoExtension(originalName) ?? "mp4";
  const stem = originalName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  let uniqueSuffix: string;
  if (typeof globalThis.crypto?.randomUUID === "function") {
    uniqueSuffix = globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  } else {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    uniqueSuffix = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  return `videos/${stem || "legal-video"}-${Date.now()}-${uniqueSuffix}.${ext}`;
}

/**
 * Verifies a legal-videos storage path stays strictly inside `videos/` with an allowed extension.
 */
export function isSafeVideoStoragePath(path: string | null | undefined): boolean {
  if (!path) return false;
  const trimmed = path.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 500 ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.startsWith("/")
  ) {
    return false;
  }
  return /^videos\/[a-z0-9][a-z0-9._-]*\.(mp4|webm|mov|ogg|m4v)$/i.test(trimmed);
}
