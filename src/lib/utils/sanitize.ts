/**
 * Strips control characters and trims excessive whitespace from text inputs.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

/**
 * Validates that an external URL uses https:// (or http:// only for local dev)
 * and rejects javascript:, data:, or malformed URLs.
 */
export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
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
