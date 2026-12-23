export type LhcBenchCode = "L" | "R" | "M" | "B";

export type LhcListKey =
  | "last_hearing"
  | "regular"
  | "urgent"
  | "supplementary"
  | "diary_objection";

export interface LhcBenchOption {
  code: LhcBenchCode;
  forumCode: "LHC" | "LHC_RAWALPINDI" | "LHC_MULTAN" | "LHC_BAHAWALPUR";
  label: string;
  shortLabel: string;
  location: string;
}

export interface LhcListTabDefinition {
  key: LhcListKey;
  label: string;
  shortLabel: string;
  portalPageUrl: string;
  supportsBenchFilter: boolean;
}

export const LHC_FORUM_CODES = new Set([
  "LHC",
  "LHC_MULTAN",
  "LHC_RAWALPINDI",
  "LHC_BAHAWALPUR",
]);

export function isLhcForumCode(courtCode: string | null | undefined): boolean {
  return Boolean(courtCode && LHC_FORUM_CODES.has(courtCode));
}

const DEFAULT_LHC_BENCH: LhcBenchOption = {
  code: "L",
  forumCode: "LHC",
  label: "Lahore (Principal Seat)",
  shortLabel: "Lahore",
  location: "All",
};

export const LHC_BENCH_OPTIONS: readonly LhcBenchOption[] = [
  DEFAULT_LHC_BENCH,
  {
    code: "R",
    forumCode: "LHC_RAWALPINDI",
    label: "Rawalpindi Bench",
    shortLabel: "Rawalpindi",
    location: "RWPAbid",
  },
  {
    code: "M",
    forumCode: "LHC_MULTAN",
    label: "Multan Bench",
    shortLabel: "Multan",
    location: "Mulriaz",
  },
  {
    code: "B",
    forumCode: "LHC_BAHAWALPUR",
    label: "Bahawalpur Bench",
    shortLabel: "Bahawalpur",
    location: "bwpsaeed",
  },
] as const;

export const DEFAULT_LHC_LIST_TAB: LhcListTabDefinition = {
  key: "last_hearing",
  label: "Last Hearing Status",
  shortLabel: "Last Hearing",
  portalPageUrl: "https://data.lhc.gov.pk/case_management/last_hearing_status",
  supportsBenchFilter: true,
};

export const LHC_LIST_TABS: readonly LhcListTabDefinition[] = [
  DEFAULT_LHC_LIST_TAB,
  {
    key: "regular",
    label: "Regular Cause List",
    shortLabel: "Regular List",
    portalPageUrl: "https://data.lhc.gov.pk/case_management/regular_cause_list",
    supportsBenchFilter: false,
  },
  {
    key: "urgent",
    label: "Urgent Cause List",
    shortLabel: "Urgent List",
    portalPageUrl: "https://data.lhc.gov.pk/case_management/urgent_cause_list",
    supportsBenchFilter: false,
  },
  {
    key: "supplementary",
    label: "Supplementary List",
    shortLabel: "Supplementary",
    portalPageUrl: "https://data.lhc.gov.pk/case_management/supplementary_cause_list",
    supportsBenchFilter: false,
  },
  {
    key: "diary_objection",
    label: "Diary Objections",
    shortLabel: "Diary Objections",
    portalPageUrl: "https://data.lhc.gov.pk/case_management/diary_objection_cases",
    supportsBenchFilter: true,
  },
] as const;

export function forumCodeToLhcBench(courtCode: string): LhcBenchCode {
  switch (courtCode) {
    case "LHC_RAWALPINDI":
      return "R";
    case "LHC_MULTAN":
      return "M";
    case "LHC_BAHAWALPUR":
      return "B";
    default:
      return "L";
  }
}

export function getLhcBenchOption(bench: LhcBenchCode): LhcBenchOption {
  return LHC_BENCH_OPTIONS.find((b) => b.code === bench) ?? DEFAULT_LHC_BENCH;
}

export function getLhcListTab(key: LhcListKey): LhcListTabDefinition {
  return LHC_LIST_TABS.find((t) => t.key === key) ?? DEFAULT_LHC_LIST_TAB;
}

export interface ParsedLhcDirectQuery {
  isPartySearch: boolean;
  searchToken: string;
  diaryDigits: string;
}

/**
 * Mirrors PHP `build_lhc_search_token()` so direct browser requests hit the exact
 * LHC parameter format (CM/1/78808/26, 78821/26, 68-B-25, diary digits, or party name).
 */
export function parseLhcDirectQuery(
  rawQuery: string,
  fallbackYear?: string
): ParsedLhcDirectQuery {
  const cleaned = rawQuery.replace(/\s+/g, " ").trim().replace(/^\[+|\]+$/g, "");
  const hasDigits = /\d/.test(cleaned);
  const isPartySearch = !hasDigits;

  if (isPartySearch) {
    return {
      isPartySearch: true,
      searchToken: cleaned,
      diaryDigits: "",
    };
  }

  const trimmedYear = (fallbackYear ?? "").trim();
  const shortYear = trimmedYear.length >= 2 ? trimmedYear.slice(-2) : "";

  let searchToken = cleaned;
  let match = cleaned.match(/(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i);
  if (match && match[1] && match[2]) {
    searchToken = `${match[1].toUpperCase()}/${match[2].slice(-2)}`;
  } else if ((match = cleaned.match(/(CM\/\d+\/\d+)$/i)) && match[1]) {
    searchToken = shortYear
      ? `${match[1].toUpperCase()}/${shortYear}`
      : match[1].toUpperCase();
  } else if ((match = cleaned.match(/(\d+-[A-Z])-(\d{2,4})$/i)) && match[1] && match[2]) {
    searchToken = `${match[1].toUpperCase()}-${match[2].slice(-2)}`;
  } else if ((match = cleaned.match(/(\d+)\s*\/\s*(\d{2,4})$/)) && match[1] && match[2]) {
    searchToken = `${match[1]}/${match[2].slice(-2)}`;
  } else {
    const digits = cleaned.match(/\d+/g);
    const last = digits && digits.length > 0 ? digits[digits.length - 1] : undefined;
    if (last) {
      searchToken = shortYear ? `${last}/${shortYear}` : last;
    }
  }

  const diaryMatch =
    cleaned.match(/(?:^|[/\\-])(\d{2,7})(?:[/\\-]\d{2,4})?$/) ??
    cleaned.match(/\d+/);
  const diaryDigits = diaryMatch ? (diaryMatch[1] ?? diaryMatch[0] ?? "") : "";

  return {
    isPartySearch: false,
    searchToken,
    diaryDigits,
  };
}

export function buildLhcDirectResultUrl(
  listKey: LhcListKey,
  rawQuery: string,
  bench: LhcBenchCode,
  fallbackYear?: string
): string {
  const parsed = parseLhcDirectQuery(rawQuery, fallbackYear);
  const benchOpt = getLhcBenchOption(bench);
  const caseParam = parsed.isPartySearch ? "" : parsed.searchToken;
  const partyParam = parsed.isPartySearch ? parsed.searchToken : "";

  switch (listKey) {
    case "last_hearing":
      return (
        "https://data.lhc.gov.pk/dynamic/case_status_result.php?" +
        new URLSearchParams({
          courtName: "All Courts",
          bench: benchOpt.code,
          caseNumber: caseParam,
          hearingDate: "",
          partyName: partyParam,
        }).toString()
      );
    case "regular":
      return (
        "https://data.lhc.gov.pk/dynamic/cause_list_regular_result.php?" +
        new URLSearchParams({
          weekDay: "0",
          courtName: "All Courts",
          color: "0",
          location: benchOpt.location,
          bench: "",
          caseNumber: caseParam,
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
          lawyer_cnic: "",
          lawyer_mobile: "",
        }).toString()
      );
    case "urgent":
      return (
        "https://data.lhc.gov.pk/dynamic/cause_list_urgent2_result.php?" +
        new URLSearchParams({
          courtName: "All Courts",
          bench: "",
          location: benchOpt.location,
          caseNumber: caseParam,
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
          lawyer_cnic: "",
          lawyer_mobile: "",
        }).toString()
      );
    case "supplementary":
      return (
        "https://data.lhc.gov.pk/dynamic/cause_list_supply_result.php?" +
        new URLSearchParams({
          format1: "court",
          issueDate: "",
          hearingDate: "",
          courtName: "All Courts",
          bench: "",
          color: "0",
          location: benchOpt.location,
          caseNumber: caseParam,
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
          lawyer_cnic: "",
          lawyer_mobile: "",
        }).toString()
      );
    case "diary_objection":
      return (
        "https://data.lhc.gov.pk/dynamic/diary_objection_result.php?" +
        new URLSearchParams({
          bench: benchOpt.code,
          diaryNumber: parsed.isPartySearch ? "" : parsed.diaryDigits,
          diaryDate: "",
          lawyerCode: "",
          lawyerName: "",
          partyName: partyParam,
        }).toString()
      );
  }
}
