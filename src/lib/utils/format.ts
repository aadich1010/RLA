import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "Not recorded";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return String(value);
  return format(date, "dd MMM yyyy, hh:mm a");
}

export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return String(value);
  return format(date, "dd MMM yyyy");
}

export function formatRelativeTime(value: string | Date | null | undefined): string {
  if (!value) return "Never synced";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return String(value);
  return formatDistanceToNow(date, { addSuffix: true });
}

export function normalizeCaseNumber(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toUpperCase();
}

/**
 * Splits combined case identifiers like "62386/26", "12470/2021", or
 * "C.P.L.A.1283/2026" into a clean case number and 4-digit institution year.
 */
export function parseCaseNumberAndYear(
  rawCaseNumber: string,
  fallbackYear?: string
): { caseNumber: string; caseYear: string } {
  const normalized = normalizeCaseNumber(rawCaseNumber);
  const currentYear = new Date().getFullYear();
  const safeFallbackYear =
    fallbackYear && /^\d{4}$/.test(fallbackYear.trim())
      ? fallbackYear.trim()
      : String(currentYear);

  // Match trailing "/YY" or "/YYYY"
  const trailingYearMatch = normalized.match(/^(.+?)\s*\/\s*(\d{2}|\d{4})$/);
  if (trailingYearMatch && trailingYearMatch[1] && trailingYearMatch[2]) {
    const baseNumber = trailingYearMatch[1].trim();
    const rawYear = trailingYearMatch[2];
    let resolvedYear = rawYear;

    if (rawYear.length === 2) {
      const twoDigit = Number(rawYear);
      const currentTwoDigit = currentYear % 100;
      resolvedYear =
        twoDigit <= currentTwoDigit + 1 ? `20${rawYear}` : `19${rawYear}`;
    }

    const numericYear = Number(resolvedYear);
    if (baseNumber.length > 0 && numericYear >= 1947 && numericYear <= currentYear + 1) {
      return {
        caseNumber: baseNumber,
        caseYear: resolvedYear,
      };
    }
  }

  return {
    caseNumber: normalized,
    caseYear: safeFallbackYear,
  };
}

export function sanitizePhoneForWhatsApp(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  customMessage?: string
): string | null {
  const digits = sanitizePhoneForWhatsApp(whatsappNumber);
  if (digits.length < 10) {
    return null;
  }

  const defaultMessage =
    "Assalam-o-Alaikum Rehmat Law Associates, I would like to schedule a confidential legal consultation.";
  const text = encodeURIComponent(customMessage?.trim() || defaultMessage);
  return `https://wa.me/${digits}?text=${text}`;
}

export function buildTelUrl(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.length < 7) {
    return null;
  }
  return `tel:${cleaned}`;
}
