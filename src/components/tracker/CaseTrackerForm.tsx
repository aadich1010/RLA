import { useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import {
  Search,
  Landmark,
  CalendarClock,
  Gavel,
  Clock,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
  Info,
  Briefcase,
  MapPin,
  FileDown,
  ArrowLeft,
  Eye,
  X,
  ClipboardList,
  ClipboardCheck,
  ListChecks,
  Scale,
} from "lucide-react";
import { RLA_CASES_FORUM_CODE, TRACKER_FORUM_OPTIONS } from "@/config/courts";
import {
  trackCaseLookupSchema,
  type LhcListFilterValue,
  type TrackCaseLookupInput,
} from "@/lib/validations";
import type {
  CaseTrackApiResponse,
  TrackedCaseListItem,
  TrackedCaseRow,
} from "@/types";
import {
  formatDateTime,
  formatRelativeTime,
  formatShortDate,
} from "@/lib/utils/format";
import { normalizePreviousHearingDates } from "@/lib/utils/rla-case";
import { CaseTitleText } from "@/components/ui/CaseTitleText";
import { trackCasePublic } from "@/lib/api/client";

function formatHearingValue(value: string | null | undefined): string {
  if (!value || !value.trim()) return "To be fixed / awaiting cause list";
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return formatShortDate(trimmed);
  }
  return trimmed;
}

function fallbackLegacyRowToItem(row: TrackedCaseRow): TrackedCaseListItem {
  return {
    id: row.id,
    recordKind: "tracked_case",
    serialNumber: null,
    courtCode: row.court_code,
    courtName: row.court_name,
    caseNumber: row.case_number,
    caseYear: row.case_year,
    caseTitle:
      row.case_title ||
      row.petitioner_vs_respondent ||
      `Case No. ${row.case_number}${row.case_year ? ` / ${row.case_year}` : ""}`,
    petitionerVsRespondent: row.petitioner_vs_respondent,
    previousHearingDate: null,
    currentHearingDate: null,
    nextHearingDate: row.next_hearing_date,
    caseFor: null,
    location: null,
    benchJudge: row.bench_judge,
    caseStatus: row.case_status,
    category: null,
    summary: null,
    outcome: null,
    clerkNotes: row.clerk_notes,
    pdfUrl: null,
    sourceType: row.source_type === "court_portal" ? "court_portal" : "manual",
    sourcePortalUrl: row.source_portal_url,
    lastSyncedAt: row.last_synced_at,
    updatedAt: row.updated_at,
  };
}

const LHC_FORUM_CODES = new Set([
  "LHC",
  "LHC_MULTAN",
  "LHC_RAWALPINDI",
  "LHC_BAHAWALPUR",
]);

const LHC_PORTAL_SECTIONS: ReadonlyArray<{
  key: LhcListFilterValue | "roster";
  label: string;
  href: string;
  searchable: boolean;
}> = [
  {
    key: "urgent",
    label: "Urgent Cause List",
    href: "https://data.lhc.gov.pk/case_management/urgent_cause_list",
    searchable: true,
  },
  {
    key: "supplementary",
    label: "Supplementary Cause List",
    href: "https://data.lhc.gov.pk/case_management/supplementary_cause_list",
    searchable: true,
  },
  {
    key: "regular",
    label: "Regular Cause List",
    href: "https://data.lhc.gov.pk/case_management/regular_cause_list",
    searchable: true,
  },
  {
    key: "diary_objection",
    label: "Diary Objection Cases",
    href: "https://data.lhc.gov.pk/case_management/diary_objection_cases",
    searchable: true,
  },
  {
    key: "last_hearing",
    label: "Last Hearing Status",
    href: "https://data.lhc.gov.pk/case_management/last_hearing_status",
    searchable: true,
  },
  {
    key: "roster",
    label: "Roster of Sittings",
    href: "https://data.lhc.gov.pk/case_management/roster_of_sittings",
    searchable: false,
  },
];

export function CaseTrackerForm() {
  const [result, setResult] = useState<CaseTrackApiResponse | null>(null);
  const [selectedListItem, setSelectedListItem] =
    useState<TrackedCaseListItem | null>(null);
  const [listFilter, setListFilter] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TrackCaseLookupInput>({
    resolver: zodResolver(trackCaseLookupSchema),
    defaultValues: {
      court: "LHC",
      caseNumber: "",
      lhcList: "all",
    },
  });

  const selectedCourt = useWatch({ control, name: "court" });
  const selectedLhcList = useWatch({ control, name: "lhcList" }) ?? "all";
  const isRlaSelected = selectedCourt === RLA_CASES_FORUM_CODE;
  const isLhcSelected = LHC_FORUM_CODES.has(selectedCourt);

  async function onSubmit(values: TrackCaseLookupInput) {
    setApiError(null);
    setResult(null);
    setSelectedListItem(null);
    setListFilter("");

    try {
      const payload = await trackCasePublic({
        court: values.court,
        caseNumber: values.caseNumber?.trim() ?? "",
        lhcList: LHC_FORUM_CODES.has(values.court)
          ? (values.lhcList ?? "all")
          : undefined,
      });
      setResult(payload);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Network error while connecting to the case tracking service."
      );
    }
  }

  const filteredListRecords = useMemo(() => {
    const items = result?.records ?? [];
    const term = listFilter.trim().toLowerCase();
    if (!term) return items;

    return items.filter((item) => {
      const haystack = [
        item.serialNumber ? String(item.serialNumber) : "",
        item.caseNumber ?? "",
        item.caseYear ?? "",
        item.caseTitle,
        item.petitionerVsRespondent ?? "",
        item.courtName,
        item.location ?? "",
        item.benchJudge ?? "",
        item.caseFor ?? "",
        item.category ?? "",
        item.caseStatus ?? "",
        item.nextHearingDate ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [result?.records, listFilter]);

  function openListItemDetail(item: TrackedCaseListItem) {
    setSelectedListItem(item);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Active single detail record (either direct single-case search OR clicked row from full list)
  const activeSingleItem: TrackedCaseListItem | null = selectedListItem
    ? selectedListItem
    : result && result.found && result.mode === "single"
      ? result.detailItem ?? (result.record ? fallbackLegacyRowToItem(result.record) : null)
      : null;

  const isViewingListDetail = Boolean(selectedListItem);
  const showFullList = Boolean(
    result &&
      result.found &&
      result.mode === "list" &&
      result.records &&
      result.records.length > 0 &&
      !selectedListItem
  );

  return (
    <div className="space-y-8">
      {/* Search Card */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="surface-card p-6 sm:p-8"
      >
        <div className="mb-6 border-b border-midnight/10 pb-5">
          <p className="editorial-kicker mb-2">Client Matter Lookup</p>
          <h2 className="font-serif text-2xl font-medium text-midnight">
            Search Court Case Status
          </h2>
          <p className="mt-1.5 text-sm text-mutedslate">
            Select a court forum or <strong className="text-midnight">RLA Cases</strong>.
            Enter a specific case number to view only that case&apos;s details, or leave
            Case Number blank to display the complete list of relevant cases.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="tracker-court" className="form-label">
              Court Forum <span className="text-red-800">*</span>
            </label>
            <select
              id="tracker-court"
              className="form-input"
              aria-invalid={Boolean(errors.court)}
              {...register("court")}
            >
              {TRACKER_FORUM_OPTIONS.map((forum) => (
                <option key={forum.code} value={forum.code}>
                  {forum.name}
                </option>
              ))}
            </select>
            {errors.court && (
              <p className="mt-1.5 text-xs text-red-800">{errors.court.message}</p>
            )}
          </div>

          <div className="md:col-span-7">
            <label htmlFor="tracker-case-number" className="form-label">
              Case Number / Diary No. / Party Name{" "}
              <span className="font-normal normal-case tracking-normal text-mutedslate">
                (Optional — leave blank for full list)
              </span>
            </label>
            <input
              id="tracker-case-number"
              type="text"
              placeholder={
                isRlaSelected
                  ? "e.g., 520/16, 1-85/2026, 84, or leave blank to show all RLA cases"
                  : isLhcSelected
                    ? "e.g., CM/1/44082/24, 78821/26, 68-B-25, Diary No., or Party Name"
                    : "e.g., 62386/26, 74064, or leave blank to show all court cases"
              }
              className="form-input font-data"
              aria-invalid={Boolean(errors.caseNumber)}
              {...register("caseNumber")}
            />
            {errors.caseNumber && (
              <p className="mt-1.5 text-xs text-red-800">
                {errors.caseNumber.message}
              </p>
            )}
          </div>
        </div>

        {/* Lahore High Court Live Multi-List Filter & Official 6-Portal Quick Strip */}
        {isLhcSelected && (
          <div className="mt-5 rounded-sm border border-champagne/35 bg-ivory/75 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-champagne" aria-hidden="true" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-midnight">
                  Lahore High Court Live Portal Lists
                </p>
              </div>
              <button
                type="button"
                onClick={() => setValue("lhcList", "all")}
                className={
                  selectedLhcList === "all"
                    ? "rounded-sm bg-midnight px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-champagne"
                    : "rounded-sm border border-midnight/15 bg-white px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-midnight hover:border-champagne"
                }
              >
                All 5 Searchable Lists
              </button>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {LHC_PORTAL_SECTIONS.map((sec) => {
                const isActive =
                  sec.searchable &&
                  (selectedLhcList === sec.key || selectedLhcList === "all");
                const isFocused = sec.searchable && selectedLhcList === sec.key;

                if (!sec.searchable) {
                  return (
                    <a
                      key={sec.key}
                      href={sec.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-sm border border-midnight/15 bg-white px-3 py-2 text-xs font-medium text-midnight transition-colors hover:border-champagne hover:bg-champagne/10"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Landmark className="h-3.5 w-3.5 shrink-0 text-champagne" />
                        <span className="truncate">{sec.label}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-mutedslate" />
                    </a>
                  );
                }

                const IconComp =
                  sec.key === "urgent"
                    ? ClipboardList
                    : sec.key === "supplementary"
                      ? ClipboardCheck
                      : sec.key === "diary_objection"
                        ? Gavel
                        : ListChecks;

                return (
                  <div
                    key={sec.key}
                    className={
                      isFocused
                        ? "flex items-center justify-between gap-1.5 rounded-sm border border-midnight bg-midnight px-3 py-2 text-xs font-semibold text-ivory shadow-sm"
                        : isActive
                          ? "flex items-center justify-between gap-1.5 rounded-sm border border-champagne/55 bg-white px-3 py-2 text-xs font-medium text-midnight"
                          : "flex items-center justify-between gap-1.5 rounded-sm border border-midnight/12 bg-white/75 px-3 py-2 text-xs font-medium text-mutedslate hover:border-champagne"
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setValue(
                          "lhcList",
                          isFocused ? "all" : (sec.key as LhcListFilterValue)
                        )
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left hover:!shadow-none"
                      title={
                        isFocused
                          ? `Searching only ${sec.label} — click to search all 5 lists`
                          : `Click to search only ${sec.label}`
                      }
                    >
                      <IconComp
                        className={
                          isFocused
                            ? "h-3.5 w-3.5 shrink-0 text-champagne"
                            : "h-3.5 w-3.5 shrink-0 text-champagne"
                        }
                        aria-hidden="true"
                      />
                      <span className="truncate">{sec.label}</span>
                    </button>
                    <a
                      href={sec.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open official LHC ${sec.label}`}
                      aria-label={`Open official LHC ${sec.label}`}
                      className={
                        isFocused
                          ? "shrink-0 rounded-sm p-0.5 text-champagne/80 hover:text-champagne"
                          : "shrink-0 rounded-sm p-0.5 text-mutedslate hover:text-midnight"
                      }
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11px] text-mutedslate">
              {selectedLhcList === "all"
                ? "Live search automatically checks Urgent, Supplementary, Regular Cause Lists, Diary Objection Cases, and Last Hearing Status simultaneously. Click any tile above to filter to a single list."
                : `Filtered to search only LHC ${LHC_PORTAL_SECTIONS.find((s) => s.key === selectedLhcList)?.label ?? ""}. Click "All 5 Searchable Lists" to search all lists together.`}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-midnight/10 pt-5">
          <p className="text-xs text-mutedslate">
            {isRlaSelected
              ? "Displays cases added under RLA Cases in the Counsel Portal. Enter a case number to view a single case."
              : "Cached external portal queries refresh automatically after 12 hours; RLA docket and clerk records display their verification timestamp."}
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-navy px-7 py-3.5"
          >
            <Search className="h-4 w-4 text-champagne" />
            {isSubmitting ? "Checking Records..." : "Track Case Status"}
          </button>
        </div>
      </form>

      <div ref={resultsTopRef} />

      {/* Error Banner */}
      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-sm border border-red-900/25 bg-red-50/70 p-5 text-sm text-red-950"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-800" />
          <div>
            <p className="font-semibold">Lookup Request Error</p>
            <p className="mt-1 text-red-900/80">{apiError}</p>
          </div>
        </div>
      )}

      {/* Single Case Detail Card */}
      {activeSingleItem && result && (
        <section
          aria-label="Tracked Case Details"
          className="space-y-4"
        >
          {isViewingListDetail && result.records && (
            <button
              type="button"
              onClick={() => setSelectedListItem(null)}
              className="btn-outline-navy px-4 py-2 text-[11px]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-champagne" />
              Back to {result.forumLabel} List ({result.records.length})
            </button>
          )}

          <div className="surface-card overflow-hidden">
            {/* Header & Data Provenance Strip */}
            <div className="border-b border-champagne/25 bg-midnight px-6 py-6 text-ivory sm:px-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    {activeSingleItem.courtName}
                    {activeSingleItem.serialNumber
                      ? ` • Sr. No. ${activeSingleItem.serialNumber}`
                      : ""}
                  </p>
                  <h3 className="mt-1.5 font-serif text-2xl font-normal text-ivory">
                    {activeSingleItem.petitionerBold ||
                    activeSingleItem.respondentBold ? (
                      <CaseTitleText
                        caseTitle={
                          activeSingleItem.caseTitle ||
                          activeSingleItem.petitionerVsRespondent
                        }
                        petitionerName={activeSingleItem.petitionerName}
                        respondentName={activeSingleItem.respondentName}
                        petitionerBold={activeSingleItem.petitionerBold}
                        respondentBold={activeSingleItem.respondentBold}
                        fallback={activeSingleItem.caseTitle}
                        vsClassName="text-champagne/90"
                      />
                    ) : (
                      activeSingleItem.caseTitle
                    )}
                  </h3>
                  <p className="mt-1 font-data text-sm text-ivory/75">
                    {activeSingleItem.caseNumber
                      ? `Case No. ${activeSingleItem.caseNumber}`
                      : activeSingleItem.serialNumber
                        ? `RLA Docket Sr. No. ${activeSingleItem.serialNumber}`
                        : "Case Number Not Assigned"}
                    {activeSingleItem.caseYear
                      ? ` • Year ${activeSingleItem.caseYear}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  {activeSingleItem.sourceType === "court_portal" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {result.source === "live_court_portal" && !isViewingListDetail
                        ? "Live Court Portal Sync"
                        : "Verified Court Portal Data"}
                    </span>
                  ) : activeSingleItem.sourceType === "rla_docket" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/50 bg-champagne/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-champagne">
                      <Briefcase className="h-3.5 w-3.5" />
                      RLA Cases Docket
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/50 bg-champagne/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-champagne">
                      <Info className="h-3.5 w-3.5" />
                      Clerk-Maintained Record
                    </span>
                  )}

                  {activeSingleItem.caseFor && (
                    <span className="rounded-sm bg-champagne/20 px-3 py-1 text-xs font-semibold text-champagne">
                      For: {activeSingleItem.caseFor}
                    </span>
                  )}

                  {activeSingleItem.caseStatus &&
                    activeSingleItem.caseStatus !==
                      `Fixed for ${activeSingleItem.caseFor}` && (
                      <span className="rounded-sm bg-white/10 px-3 py-1 text-xs font-medium text-ivory">
                        Status: {activeSingleItem.caseStatus}
                      </span>
                    )}
                </div>
              </div>
            </div>

            {/* Transparency Notice Banner */}
            <div
              className={
                activeSingleItem.sourceType === "court_portal"
                  ? "border-b border-emerald-800/15 bg-emerald-50/70 px-6 py-3.5 text-xs text-emerald-950 sm:px-8"
                  : "border-b border-amber-800/20 bg-amber-50/80 px-6 py-3.5 text-xs text-amber-950 sm:px-8"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="leading-relaxed">
                  {isViewingListDetail
                    ? activeSingleItem.sourceType === "rla_docket"
                      ? `Displaying chambers docket details for this ${activeSingleItem.courtName} matter from the RLA Cases register.`
                      : `Displaying tracked record details for ${activeSingleItem.courtName}.`
                    : result.notice}
                </p>
                {(activeSingleItem.sourcePortalUrl || result.officialPortalUrl) && (
                  <a
                    href={
                      activeSingleItem.sourcePortalUrl ||
                      result.officialPortalUrl ||
                      "#"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-semibold underline underline-offset-4 hover:opacity-80"
                  >
                    Official Court Portal
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Structured Case Metadata Grid */}
            <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
              <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  Petitioner vs. Respondent
                </p>
                <p className="mt-2 text-sm text-midnight">
                  <CaseTitleText
                    caseTitle={
                      activeSingleItem.petitionerVsRespondent ||
                      activeSingleItem.caseTitle
                    }
                    petitionerName={activeSingleItem.petitionerName}
                    respondentName={activeSingleItem.respondentName}
                    petitionerBold={activeSingleItem.petitionerBold}
                    respondentBold={activeSingleItem.respondentBold}
                    fallback="Pending clerk entry"
                  />
                </p>
              </div>

              <div className="rounded-sm border border-champagne/35 bg-ivory/80 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                  Next Hearing Date
                </p>
                <p className="mt-2 font-data text-sm font-semibold text-midnight">
                  {formatHearingValue(activeSingleItem.nextHearingDate)}
                </p>
              </div>

              {activeSingleItem.currentHearingDate ? (
                <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                    <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                    Current Hearing Date
                  </p>
                  <p className="mt-2 font-data text-sm font-semibold text-midnight">
                    {formatHearingValue(activeSingleItem.currentHearingDate)}
                  </p>
                </div>
              ) : (
                <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                    <Gavel className="h-3.5 w-3.5 text-champagne" />
                    {activeSingleItem.benchJudge
                      ? "Hon'ble Bench / Judge"
                      : "Location / Court Room"}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-midnight">
                    {activeSingleItem.benchJudge ||
                      activeSingleItem.location ||
                      "Bench assignment pending"}
                  </p>
                </div>
              )}

              {(() => {
                const prevDates = normalizePreviousHearingDates(
                  activeSingleItem.previousHearingDates,
                  activeSingleItem.previousHearingDate
                );
                if (prevDates.length === 0) return null;
                return (
                  <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                      <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                      Previous Hearing Date{prevDates.length > 1 ? "s" : ""}
                    </p>
                    {prevDates.length === 1 ? (
                      <p className="mt-2 font-data text-sm font-medium text-midnight">
                        {formatHearingValue(prevDates[0])}
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {prevDates.map((d, idx) => (
                          <span
                            key={`${d}-${idx}`}
                            className="inline-flex items-center rounded-sm border border-midnight/15 bg-white px-2 py-0.5 font-data text-xs font-medium text-midnight"
                          >
                            {formatHearingValue(d)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {activeSingleItem.currentHearingDate &&
                (activeSingleItem.location || activeSingleItem.benchJudge) && (
                  <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                      {activeSingleItem.benchJudge ? (
                        <Gavel className="h-3.5 w-3.5 text-champagne" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-champagne" />
                      )}
                      {activeSingleItem.benchJudge
                        ? "Hon'ble Bench / Judge"
                        : "Court Location"}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-midnight">
                      {activeSingleItem.benchJudge || activeSingleItem.location}
                    </p>
                  </div>
                )}

              <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  <Landmark className="h-3.5 w-3.5 text-champagne" />
                  {activeSingleItem.category
                    ? "Stage & Practice Category"
                    : "Forum & Current Stage"}
                </p>
                <p className="mt-2 text-sm font-medium text-midnight">
                  {activeSingleItem.caseStatus || "Active / Under Adjudication"}
                </p>
                {activeSingleItem.category && (
                  <p className="mt-1 text-xs text-mutedslate">
                    {activeSingleItem.category}
                  </p>
                )}
              </div>

              <div className="rounded-sm border border-midnight/10 bg-ivory/60 p-4 sm:col-span-2 lg:col-span-1">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  <Clock className="h-3.5 w-3.5 text-champagne" />
                  Last Synchronized / Updated
                </p>
                <p className="mt-2 font-data text-sm font-medium text-midnight">
                  {formatDateTime(
                    activeSingleItem.lastSyncedAt || activeSingleItem.updatedAt
                  )}
                </p>
                <p className="mt-0.5 text-xs text-mutedslate">
                  {formatRelativeTime(
                    activeSingleItem.lastSyncedAt || activeSingleItem.updatedAt
                  )}
                </p>
                {!isViewingListDetail && result.cacheValidUntil && (
                  <p className="mt-1 font-data text-[11px] text-mutedslate">
                    Cache valid until {formatDateTime(result.cacheValidUntil)}
                  </p>
                )}
              </div>
            </div>

            {/* RLA Case Summary & Outcome */}
            {activeSingleItem.summary && (
              <div className="border-t border-midnight/10 bg-ivory/40 px-6 py-4 sm:px-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  Case Summary
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-midnight">
                  {activeSingleItem.summary}
                </p>
              </div>
            )}

            {activeSingleItem.outcome && (
              <div className="border-t border-midnight/10 bg-ivory/60 px-6 py-4 sm:px-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  Recorded Outcome / Disposition
                </p>
                <p className="mt-1 text-sm font-medium text-midnight">
                  {activeSingleItem.outcome}
                </p>
              </div>
            )}

            {activeSingleItem.clerkNotes && (
              <div className="border-t border-midnight/10 bg-ivory/40 px-6 py-4 sm:px-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-mutedslate">
                  Chambers Clerk Update
                </p>
                <p className="mt-1 text-sm text-midnight">
                  {activeSingleItem.clerkNotes}
                </p>
              </div>
            )}

            {/* Attachments */}
            {activeSingleItem.pdfUrl && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-midnight/10 bg-white px-6 py-4 sm:px-8">
                <a
                  href={activeSingleItem.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold px-4 py-2 text-[11px]"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Open Attached PDF
                </a>
              </div>
            )}

            {/* Related Matching Entries (for single-case lookup with extra matches) */}
            {!isViewingListDetail &&
              result.additionalMatches &&
              result.additionalMatches.length > 0 && (
                <div className="border-t border-midnight/10 bg-white px-6 py-6 sm:px-8">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne">
                    Related Matching Entries ({result.additionalMatches.length})
                  </p>
                  <p className="mt-1 text-xs text-mutedslate">
                    Multiple case entries matched this case number:
                  </p>
                  <div className="mt-4 overflow-x-auto rounded-sm border border-midnight/10">
                    <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-midnight/10 bg-ivory/80 text-[10px] uppercase tracking-wider text-mutedslate">
                          <th className="px-4 py-2.5">Case #</th>
                          <th className="px-4 py-2.5">Parties</th>
                          <th className="px-4 py-2.5">Bench / Location</th>
                          <th className="px-4 py-2.5">Hearing Date</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-midnight/10">
                        {result.additionalMatches.map((m, idx) => (
                          <tr
                            key={`${m.caseTitle}-${idx}`}
                            className="hover:bg-ivory/40"
                          >
                            <td className="px-4 py-3 font-data font-semibold text-midnight">
                              {m.caseTitle}
                            </td>
                            <td className="px-4 py-3 text-midnight">
                              {m.petitionerVsRespondent}
                            </td>
                            <td className="px-4 py-3 text-mutedslate">
                              {m.benchJudge}
                            </td>
                            <td className="px-4 py-3 font-data text-midnight">
                              {m.hearingDate}
                            </td>
                            <td className="px-4 py-3 text-midnight">
                              {m.caseStatus}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
          </div>
        </section>
      )}

      {/* Full Cases List View (when Case Number is left blank) */}
      {showFullList && result && result.records && (
        <section
          aria-label={`${result.forumLabel} Case List`}
          className="surface-card overflow-hidden"
        >
          {/* List Header */}
          <div className="border-b border-champagne/25 bg-midnight px-6 py-6 text-ivory sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  {result.source === "rla_docket"
                    ? "Counsel Portal — RLA Cases Docket"
                    : "Registered Court Cases"}
                </p>
                <h3 className="mt-1.5 font-serif text-2xl font-medium text-ivory">
                  {result.forumLabel}
                </h3>
                <p className="mt-1 font-data text-xs text-ivory/75">
                  Showing {filteredListRecords.length} of {result.records.length}{" "}
                  {result.records.length === 1 ? "case" : "cases"}
                </p>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/50 bg-champagne/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-champagne">
                  <Briefcase className="h-3.5 w-3.5" />
                  {result.records.length}{" "}
                  {result.records.length === 1 ? "Total Case" : "Total Cases"}
                </span>
                {result.officialPortalUrl && (
                  <a
                    href={result.officialPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ivory/80 underline underline-offset-4 hover:text-champagne"
                  >
                    Official Court Portal
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Notice + Quick Filter Strip */}
          <div className="border-b border-midnight/10 bg-ivory/70 px-6 py-4 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-mutedslate">
                {result.notice}
              </p>

              {result.records.length > 5 && (
                <div className="relative shrink-0 sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedslate" />
                  <input
                    type="text"
                    value={listFilter}
                    onChange={(e) => setListFilter(e.target.value)}
                    placeholder="Quick filter list..."
                    aria-label="Filter displayed cases"
                    className="form-input py-2 pl-8 pr-8 text-xs"
                  />
                  {listFilter && (
                    <button
                      type="button"
                      onClick={() => setListFilter("")}
                      aria-label="Clear filter"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-mutedslate hover:text-midnight"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Responsive Cases Table */}
          {filteredListRecords.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-midnight/10 bg-ivory/90 text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate">
                    <th className="px-4 py-3">Case No.</th>
                    <th className="px-4 py-3">Case Title / Parties</th>
                    <th className="px-4 py-3">Court &amp; Location</th>
                    <th className="px-4 py-3">Hearing Dates &amp; Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-midnight/10 bg-white">
                  {filteredListRecords.map((item) => (
                    <tr
                      key={`${item.recordKind}-${item.id}`}
                      onClick={() => openListItemDetail(item)}
                      className="cursor-pointer transition-colors hover:bg-ivory/60"
                    >
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        {item.serialNumber && (
                          <span className="mb-1 inline-block rounded-sm bg-midnight/5 px-1.5 py-0.5 font-data text-[10px] font-semibold text-mutedslate">
                            Sr. {item.serialNumber}
                          </span>
                        )}
                        <p className="font-data text-xs font-semibold text-midnight">
                          {item.caseNumber || "—"}
                        </p>
                        {item.caseYear && (
                          <p className="mt-0.5 font-data text-[11px] text-mutedslate">
                            Year: {item.caseYear}
                          </p>
                        )}
                      </td>

                      <td className="max-w-[240px] px-4 py-3.5 align-top">
                        <p className="leading-snug text-midnight">
                          <CaseTitleText
                            caseTitle={item.caseTitle}
                            petitionerName={item.petitionerName}
                            respondentName={item.respondentName}
                            petitionerBold={item.petitionerBold}
                            respondentBold={item.respondentBold}
                            fallback={item.caseTitle}
                          />
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {item.caseFor && (
                            <span className="inline-flex items-center rounded-sm border border-champagne/40 bg-ivory px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
                              For: {item.caseFor}
                            </span>
                          )}
                          {item.sourceType === "court_portal" && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-700/25 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Portal Sync
                            </span>
                          )}
                        </div>
                        {item.category && (
                          <p className="mt-1 text-[11px] text-mutedslate">
                            {item.category}
                          </p>
                        )}
                      </td>

                      <td className="max-w-[200px] px-4 py-3.5 align-top">
                        <p className="font-medium text-midnight">
                          {item.courtName}
                        </p>
                        {item.location && (
                          <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-mutedslate">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-champagne" />
                            <span>{item.location}</span>
                          </p>
                        )}
                        {!item.location && item.benchJudge && (
                          <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-mutedslate">
                            <Gavel className="mt-0.5 h-3 w-3 shrink-0 text-champagne" />
                            <span className="line-clamp-2">{item.benchJudge}</span>
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <div className="space-y-0.5 font-data text-[11px]">
                          {item.nextHearingDate ? (
                            <p className="flex items-center gap-1 font-semibold text-midnight">
                              <CalendarClock className="h-3 w-3 shrink-0 text-champagne" />
                              <span>Next: {formatHearingValue(item.nextHearingDate)}</span>
                            </p>
                          ) : (
                            <p className="text-mutedslate">Next: To be fixed</p>
                          )}
                          {item.currentHearingDate && (
                            <p className="text-mutedslate">
                              Curr: {formatHearingValue(item.currentHearingDate)}
                            </p>
                          )}
                          {(() => {
                            const prevDates = normalizePreviousHearingDates(
                              item.previousHearingDates,
                              item.previousHearingDate
                            );
                            if (prevDates.length === 0) return null;
                            const visible = prevDates.slice(0, 2);
                            const extra = prevDates.length - visible.length;
                            return (
                              <div className="text-mutedslate/80">
                                {visible.map((d, idx) => (
                                  <p key={`${d}-${idx}`}>
                                    {idx === 0 ? "Prev: " : "      "}
                                    {formatHearingValue(d)}
                                  </p>
                                ))}
                                {extra > 0 && (
                                  <p className="text-[10px] font-medium text-champagne">
                                    +{extra} more previous
                                  </p>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                        {item.caseStatus &&
                          item.caseStatus !== `Fixed for ${item.caseFor}` && (
                            <p className="mt-1 max-w-[180px] whitespace-normal text-[11px] leading-snug text-mutedslate">
                              {item.caseStatus}
                            </p>
                          )}
                      </td>

                      <td
                        className="px-4 py-3.5 align-top text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openListItemDetail(item)}
                            className="inline-flex items-center gap-1 rounded-sm border border-midnight/20 bg-white px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-ivory"
                          >
                            <Eye className="h-3 w-3 text-champagne" />
                            Details
                          </button>
                          {item.pdfUrl && (
                            <a
                              href={item.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open Attached PDF"
                              aria-label={`Open PDF for ${item.caseTitle}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-champagne/40 bg-ivory text-midnight transition-colors hover:border-champagne hover:bg-champagne/20"
                            >
                              <FileDown className="h-3.5 w-3.5 text-champagne" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-midnight">
                No cases match your quick filter &ldquo;{listFilter}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setListFilter("")}
                className="btn-outline-navy mt-3 px-4 py-2 text-[11px]"
              >
                Clear Filter
              </button>
            </div>
          )}
        </section>
      )}

      {/* Not Found State */}
      {result && !result.found && (
        <div className="surface-card p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-champagne/40 bg-ivory text-champagne">
            <Info className="h-5 w-5" />
          </div>
          <h3 className="font-serif text-xl font-medium text-midnight">
            No Matching Record Found
          </h3>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-mutedslate">
            {result.notice}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {result.officialPortalUrl && (
              <a
                href={result.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-navy px-5 py-2.5"
              >
                Visit Official Court Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <Link to="/contact" className="btn-navy px-5 py-2.5">
              Contact Our Chambers Clerk
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
