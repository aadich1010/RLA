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
