const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDateString(val: string): boolean {
  if (!ISO_DATE_PATTERN.test(val)) return false;
  const [y, m, d] = val.split("-").map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function splitCaseTitleParties(
  title?: string | null,
  petitioner?: string | null,
  respondent?: string | null
): { petitioner: string; respondent: string } {
  const cleanPetitioner = petitioner?.trim() ?? "";
  const cleanRespondent = respondent?.trim() ?? "";
  if (cleanPetitioner || cleanRespondent) {
    return {
      petitioner: cleanPetitioner,
      respondent: cleanRespondent,
    };
  }

  const safeTitle = title?.trim() ?? "";
  if (!safeTitle) {
    return { petitioner: "", respondent: "" };
  }

  const parts = safeTitle.split(/\s+(?:v\/s\.?|vs\.?|versus)\s+/i);
  if (parts.length >= 2) {
    return {
      petitioner: parts[0]?.trim() ?? "",
      respondent: parts.slice(1).join(" V/s ").trim(),
    };
  }

  return { petitioner: safeTitle, respondent: "" };
}

export function normalizePreviousHearingDates(
  dates?: unknown,
  singleFallback?: string | null
): string[] {
  const rawList: string[] = [];

  if (Array.isArray(dates)) {
    for (const item of dates) {
      if (typeof item === "string") {
        rawList.push(item.trim());
      }
    }
  } else if (typeof dates === "string" && dates.trim().length > 0) {
    const trimmed = dates.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === "string") rawList.push(item.trim());
          }
        }
      } catch {
        // Fallback to delimiter split below
      }
    }
    if (rawList.length === 0) {
      for (const part of trimmed.split(/[,\n;|]+/)) {
        if (part.trim()) rawList.push(part.trim());
      }
    }
  }

  const seen = new Set<string>();
  const validDates: string[] = [];
  for (const candidate of rawList) {
    if (isValidIsoDateString(candidate) && !seen.has(candidate)) {
      seen.add(candidate);
      validDates.push(candidate);
    }
  }

  if (validDates.length === 0 && typeof singleFallback === "string") {
    const fallbackTrimmed = singleFallback.trim();
    if (isValidIsoDateString(fallbackTrimmed)) {
      validDates.push(fallbackTrimmed);
    }
  }

  return validDates;
}

export function getLatestPreviousHearingDate(dates: string[]): string | null {
  if (dates.length === 0) return null;
  let latest = dates[0]!;
  for (const d of dates) {
    if (d > latest) {
      latest = d;
    }
  }
  return latest;
}

export function formatReferredBy(
  name?: string | null,
  phone?: string | null
): string | null {
  const cleanName = name?.trim() ?? "";
  const cleanPhone = phone?.trim() ?? "";
  if (cleanName && cleanPhone) return `${cleanName} (${cleanPhone})`;
  if (cleanName) return cleanName;
  if (cleanPhone) return cleanPhone;
  return null;
}

function escapeHtmlPlain(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatCaseTitleHtml(params: {
  caseTitle?: string | null;
  petitionerName?: string | null;
  respondentName?: string | null;
  petitionerBold?: boolean | null;
  respondentBold?: boolean | null;
  fallback?: string;
}): string {
  const { petitioner, respondent } = splitCaseTitleParties(
    params.caseTitle,
    params.petitionerName,
    params.respondentName
  );
  const petBold = Boolean(params.petitionerBold);
  const resBold = Boolean(params.respondentBold);

  const wrap = (text: string, isBold: boolean) => {
    const escaped = escapeHtmlPlain(text);
    return isBold
      ? `<strong style="font-weight:700;">${escaped}</strong>`
      : escaped;
  };

  if (petitioner && respondent) {
    return `${wrap(petitioner, petBold)} V/s ${wrap(respondent, resBold)}`;
  }
  if (petitioner) {
    return wrap(petitioner, petBold);
  }
  if (respondent) {
    return wrap(respondent, resBold);
  }

  const fallbackText = params.fallback?.trim() || "—";
  return escapeHtmlPlain(fallbackText);
}
