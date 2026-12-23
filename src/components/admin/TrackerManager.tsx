import { useState, useTransition } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  RefreshCw,
  X,
  CheckCircle2,
  UserCheck,
  Globe,
  ExternalLink,
  CalendarClock,
  Gavel,
  Info,
  Loader2,
  Printer,
  Scale,
} from "lucide-react";
import type { CourtCode, PaginatedResult, TrackedCaseRow } from "@/types";
import { COURTS } from "@/config/courts";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionMatrix } from "@/components/admin/RowActionMatrix";
import { ProtectedDeleteDialog } from "@/components/admin/ProtectedDeleteDialog";
import { LhcDirectPortalViewer } from "@/components/tracker/LhcDirectPortalViewer";
import { isLhcForumCode } from "@/lib/utils/lhc-portal";
import {
  deleteTrackedCaseApi,
  lookupAndTrackCourtCaseApi,
  refreshTrackedCaseApi,
  saveTrackedCaseApi,
  type AdminLiveLookupResult,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { formatDateTime, parseCaseNumberAndYear } from "@/lib/utils/format";
import { printDetailSheet } from "@/lib/utils/print";

interface TrackerManagerProps {
  data: PaginatedResult<TrackedCaseRow>;
  initialSearch: string;
  initialCourt: string;
  syncWorkerOnline?: boolean;
}

function looksLikeCaseNumberQuery(query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return false;
  return /\d/.test(trimmed) && /^[A-Za-z0-9\s/.-]+$/.test(trimmed);
}

export function TrackerManager({
  data,
  initialSearch,
  initialCourt,
  syncWorkerOnline = false,
}: TrackerManagerProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { bumpDataRevision } = useAdminAuth();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [courtFilter, setCourtFilter] = useState(initialCourt);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [liveResult, setLiveResult] = useState<AdminLiveLookupResult | null>(null);
  const [liveLookupContext, setLiveLookupContext] = useState<{
    courtCode: CourtCode;
    query: string;
  } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrackedCaseRow | null>(null);
  const [previewTarget, setPreviewTarget] = useState<TrackedCaseRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalFetching, setModalFetching] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrackedCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form fields
  const [courtCode, setCourtCode] = useState<CourtCode>("LHC");
  const [caseNumber, setCaseNumber] = useState("");
  const [caseYear, setCaseYear] = useState(String(new Date().getFullYear()));
  const [caseTitle, setCaseTitle] = useState("");
  const [parties, setParties] = useState("");
  const [nextHearingDate, setNextHearingDate] = useState("");
  const [benchJudge, setBenchJudge] = useState("");
  const [caseStatus, setCaseStatus] = useState("");
  const [sourcePortalUrl, setSourcePortalUrl] = useState("");
  const [clerkNotes, setClerkNotes] = useState("");

  function openCreate(prefill?: {
    court?: CourtCode;
    number?: string;
    year?: string;
    portalUrl?: string | null;
  }) {
    setEditing(null);
    setCourtCode(
      prefill?.court ??
        (courtFilter !== "all" ? (courtFilter as CourtCode) : "LHC")
    );
    setCaseNumber(prefill?.number ?? "");
    setCaseYear(prefill?.year ?? String(new Date().getFullYear()));
    setCaseTitle("");
    setParties("");
    setNextHearingDate("");
    setBenchJudge("");
    setCaseStatus("Pending / Fixed for Hearing");
    setSourcePortalUrl(prefill?.portalUrl ?? "");
    setClerkNotes("");
    setModalOpen(true);
  }

  function openEdit(row: TrackedCaseRow) {
    setEditing(row);
    setCourtCode(row.court_code);
    setCaseNumber(row.case_number);
    setCaseYear(row.case_year);
    setCaseTitle(row.case_title ?? "");
    setParties(row.petitioner_vs_respondent ?? "");
    setNextHearingDate(row.next_hearing_date ?? "");
    setBenchJudge(row.bench_judge ?? "");
    setCaseStatus(row.case_status ?? "");
    setSourcePortalUrl(row.source_portal_url ?? "");
    setClerkNotes(row.clerk_notes ?? "");
    setModalOpen(true);
  }

  function applyFilter(nextSearch: string, nextCourt: string) {
    const qs = new URLSearchParams();
    if (nextSearch.trim()) qs.set("search", nextSearch.trim());
    if (nextCourt && nextCourt !== "all") qs.set("court", nextCourt);
    startTransition(() => {
      navigate(
        qs.toString() ? `/admin/tracker?${qs.toString()}` : "/admin/tracker"
      );
    });
  }

  async function runLiveCourtFetch(targetCourt?: CourtCode, rawQuery?: string) {
    const selectedCourt: CourtCode =
      targetCourt ??
      (courtFilter !== "all" ? (courtFilter as CourtCode) : "LHC");
    const queryValue = (rawQuery ?? search).trim();

    if (!queryValue) {
      toast.error("Enter a case number first (e.g., 62386/26 or 12470/21).");
      return;
    }

    if (courtFilter === "all" && !targetCourt) {
      setCourtFilter("LHC");
    }

    if (fetchingLive) return;
    setFetchingLive(true);
    setLiveResult(null);
    setLiveLookupContext({ courtCode: selectedCourt, query: queryValue });

    try {
      const res = await lookupAndTrackCourtCaseApi({
        courtCode: selectedCourt,
        caseNumber: queryValue,
        autoSave: true,
      });

      if (!res.success || !res.data) {
        toast.error(res.error || "Failed to fetch live court data.");
        return;
      }

      setLiveResult(res.data);

      if (res.data.found && res.data.record) {
        toast.success(res.data.message);
        applyFilter(res.data.parsedCaseNumber, selectedCourt);
        bumpDataRevision();
      } else if (
        isLhcForumCode(selectedCourt) &&
        ["timeout", "http_error", "host_geo_blocked", "captcha_or_blocked"].includes(
          res.data.reason
        )
      ) {
        toast.info(
          "Hosting server could not reach LHC directly — loading live LHC portal via your browser."
        );
      } else {
        toast.info(res.data.message);
      }
    } finally {
      setFetchingLive(false);
    }
  }

  async function handleToolbarSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = search.trim();

    // When a specific court is selected and the admin enters a case number (e.g., 62386/26),
    // fetch directly from the live court portal and sync into the tracked cases registry.
    if (courtFilter !== "all" && looksLikeCaseNumberQuery(trimmed)) {
      await runLiveCourtFetch(courtFilter as CourtCode, trimmed);
      return;
    }

    setLiveResult(null);
    applyFilter(trimmed, courtFilter);
  }

  async function handleModalFetchLive() {
    if (!caseNumber.trim()) {
      toast.error("Enter a case number first to fetch live details.");
      return;
    }

    if (modalFetching) return;
    setModalFetching(true);
    try {
      const res = await lookupAndTrackCourtCaseApi({
        courtCode,
        caseNumber,
        caseYear,
        autoSave: false,
      });

      if (!res.success || !res.data) {
        toast.error(res.error || "Live lookup failed.");
        return;
      }

      if (res.data.found && res.data.record) {
        setCaseNumber(res.data.parsedCaseNumber);
        setCaseYear(res.data.parsedYear);
        if (res.data.record.case_title) setCaseTitle(res.data.record.case_title);
        if (res.data.record.petitioner_vs_respondent) {
          setParties(res.data.record.petitioner_vs_respondent);
        }
        if (res.data.record.next_hearing_date) {
          setNextHearingDate(res.data.record.next_hearing_date);
        }
        if (res.data.record.bench_judge) setBenchJudge(res.data.record.bench_judge);
        if (res.data.record.case_status) setCaseStatus(res.data.record.case_status);
        if (res.data.officialPortalUrl) {
          setSourcePortalUrl(res.data.officialPortalUrl);
        }
        toast.success(res.data.message);
      } else {
        toast.info(res.data.message);
        if (res.data.officialPortalUrl && !sourcePortalUrl) {
          setSourcePortalUrl(res.data.officialPortalUrl);
        }
      }
    } finally {
      setModalFetching(false);
    }
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    return qs.toString() ? `/admin/tracker?${qs.toString()}` : "/admin/tracker";
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveTrackedCaseApi({
      id: editing?.id,
      courtCode,
      caseNumber,
      caseYear,
      caseTitle,
      petitionerVsRespondent: parties,
      nextHearingDate,
      benchJudge,
      caseStatus,
      sourcePortalUrl,
      clerkNotes,
    });
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Failed to save tracked case.");
      return;
    }

    toast.success(
      editing
        ? "Tracked case updated (labeled as Clerk-Maintained)."
        : "Tracked case created."
    );
    setModalOpen(false);
    bumpDataRevision();
  }

  async function handleRefresh(row: TrackedCaseRow) {
    setRefreshingId(row.id);
    const res = await refreshTrackedCaseApi(row.id);
    setRefreshingId(null);

    if (!res.success) {
      toast.error(res.error || "Refresh failed.");
      return;
    }

    if (res.data?.refreshedFromPortal) {
      toast.success(res.data.message);
    } else {
      toast.info(res.data?.message || "Record remains clerk-maintained.");
    }
    bumpDataRevision();
  }

  function printTrackedCase(row: TrackedCaseRow) {
    printDetailSheet({
      documentTitle: `Tracked Case - ${row.case_number}/${row.case_year}`,
      heading: `Tracked Court Case — ${row.case_number} / ${row.case_year}`,
      docketLabel: "Court Case Tracker",
      rows: [
        { label: "Court / Forum", value: row.court_name },
        { label: "Case Number / Year", value: `${row.case_number} / ${row.case_year}` },
        { label: "Case Title", value: row.case_title },
        { label: "Petitioner vs. Respondent", value: row.petitioner_vs_respondent },
        { label: "Next Hearing Date", value: row.next_hearing_date || "To be fixed" },
        { label: "Bench / Judge", value: row.bench_judge },
        { label: "Case Status / Short Result", value: row.case_status },
        { label: "Clerk Notes", value: row.clerk_notes, preWrap: true },
        {
          label: "Last Synced",
          value: formatDateTime(row.last_synced_at || row.updated_at),
        },
      ],
    });
  }

  async function handleDelete(verifiedPassword: string) {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteTrackedCaseApi(deleteTarget.id, verifiedPassword);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete tracked case.");
      return;
    }
    toast.success("Tracked case moved to Deleted Cases folder.");
    setDeleteTarget(null);
    if (previewTarget?.id === deleteTarget.id) setPreviewTarget(null);
    bumpDataRevision();
  }

  const columns: DataTableColumn<TrackedCaseRow>[] = [
    {
      key: "identifier",
      header: "Court & Case No.",
      className: "px-4 align-top whitespace-nowrap",
      render: (row) => (
        <div>
          <p className="font-data text-sm font-semibold text-midnight">
            {row.case_number} / {row.case_year}
          </p>
          <p className="mt-0.5 text-xs text-mutedslate">{row.court_name}</p>
        </div>
      ),
    },
    {
      key: "parties",
      header: "Title / Parties",
      className: "px-4 align-top min-w-[200px] max-w-[260px]",
      render: (row) => {
        const title = row.case_title?.trim() || "";
        const partyText = row.petitioner_vs_respondent?.trim() || "";
        const showDistinctParties =
          Boolean(title && partyText) &&
          title.toLowerCase() !== partyText.toLowerCase();

        return (
          <div className="space-y-0.5">
            <p className="text-sm font-medium leading-snug text-midnight">
              {title || partyText || "—"}
            </p>
            {showDistinctParties && (
              <p className="text-xs leading-snug text-mutedslate">
                {partyText}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "hearing",
      header: "Next Hearing & Bench",
      className: "px-4 align-top min-w-[190px] max-w-[240px]",
      render: (row) => (
        <div className="space-y-1">
          <p className="flex items-start gap-1.5 font-data text-xs font-semibold leading-snug text-midnight">
            <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
            <span>{row.next_hearing_date || "To be fixed"}</span>
          </p>
          <p className="flex items-start gap-1.5 text-xs leading-snug text-mutedslate">
            <Gavel className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne/80" />
            <span>{row.bench_judge || "—"}</span>
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status / Short Result",
      className: "px-4 align-top min-w-[190px] max-w-[250px]",
      render: (row) => {
        const statusText = row.case_status?.trim() || "";
        const noteText = row.clerk_notes?.trim() || "";
        const showDistinctNote =
          Boolean(noteText) &&
          noteText.toLowerCase() !== statusText.toLowerCase();

        return (
          <div className="space-y-1">
            <p className="text-xs font-medium leading-snug text-midnight">
              {statusText || "—"}
            </p>
            {showDistinctNote && (
              <p className="text-[11px] italic leading-snug text-mutedslate">
                Note: {noteText}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "provenance",
      header: "Data Source & Sync",
      className: "px-4 align-top whitespace-nowrap",
      render: (row) => (
        <div className="space-y-1">
          {row.source_type === "court_portal" ? (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-emerald-700/25 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              Portal Sync
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-champagne/40 bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
              <UserCheck className="h-3 w-3 shrink-0 text-champagne" />
              Manual Clerk
            </span>
          )}
          <p className="font-data text-[11px] text-mutedslate">
            {formatDateTime(row.last_synced_at || row.updated_at)}
          </p>
          {row.source_portal_url && (
            <a
              href={row.source_portal_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-midnight/80 underline-offset-2 hover:text-champagne hover:underline"
            >
              Official Portal
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "px-4 align-top text-right whitespace-nowrap",
      render: (row) => (
        <RowActionMatrix
          itemLabel={`case ${row.case_number}/${row.case_year}`}
          onPreview={() => setPreviewTarget(row)}
          onEdit={() => openEdit(row)}
          onPrint={() => printTrackedCase(row)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const liveRecordAlreadyInTable = Boolean(
    liveResult?.found &&
      liveResult.record &&
      data.items.some(
        (item) =>
          item.id === liveResult.record?.id ||
          (item.court_code === liveResult.record?.court_code &&
            item.case_number === liveResult.record?.case_number &&
            item.case_year === liveResult.record?.case_year)
      )
  );
  const showUnsavedLiveSummaryCard = Boolean(
    liveResult &&
      liveResult.found &&
      liveResult.record &&
      !liveResult.saved &&
      !liveRecordAlreadyInTable
  );
  const showRelatedMatchesOnlyCard = Boolean(
    liveResult &&
      liveResult.found &&
      liveResult.record &&
      !showUnsavedLiveSummaryCard &&
      liveResult.additionalMatches &&
      liveResult.additionalMatches.length > 0
  );

  return (
    <div className="space-y-6">
      {/* Live Court Search & Registry Filter Bar */}
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={handleToolbarSubmit}
            className="flex flex-wrap items-center gap-2"
          >
            <select
              value={courtFilter}
              onChange={(e) => {
                setCourtFilter(e.target.value);
                setLiveResult(null);
                applyFilter(search, e.target.value);
              }}
              aria-label="Select court forum"
              className="form-input w-auto py-2 text-xs"
            >
              <option value="all">All Courts</option>
              {COURTS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g., 62386/26, 12470/21, C.P.L.A.1283/2026..."
                className="form-input py-2 pl-9 text-xs sm:w-72"
              />
            </div>

            <button
              type="submit"
              disabled={isPending || fetchingLive}
              className="btn-outline-navy px-4 py-2 text-[11px]"
            >
              {fetchingLive ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Fetching...
                </>
              ) : (
                "Search"
              )}
            </button>

            <button
              type="button"
              disabled={fetchingLive || !search.trim()}
              onClick={() =>
                runLiveCourtFetch(
                  courtFilter !== "all" ? (courtFilter as CourtCode) : "LHC",
                  search
                )
              }
              className="btn-gold px-4 py-2 text-[11px]"
            >
              {fetchingLive ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              Fetch Live from Court
            </button>

            {(search || courtFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCourtFilter("all");
                  setLiveResult(null);
                  applyFilter("", "all");
                }}
                className="px-2 py-2 text-xs font-medium text-mutedslate hover:text-midnight"
              >
                Reset
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={() => openCreate()}
            className="btn-navy px-5 py-2.5"
          >
            <Plus className="h-4 w-4 text-champagne" />
            Add Tracked Case
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-mutedslate">
          <p>
            <strong className="text-midnight">Live Portal Sync:</strong> Select{" "}
            <span className="font-medium text-midnight">
              Lahore High Court (Principal Seat, Multan, Rawalpindi &amp; Bahawalpur Benches)
            </span>{" "}
            or{" "}
            <span className="font-medium text-midnight">
              Supreme Court of Pakistan
            </span>{" "}
            (active cause list), enter a case number like{" "}
            <code className="font-data text-midnight">62386/26</code>, and click{" "}
            <strong>Search</strong> or <strong>Fetch Live from Court</strong> to fetch
            and save automatically.
          </p>
          {syncWorkerOnline && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-emerald-700/25 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Pakistan Court Sync Online
            </span>
          )}
        </div>
      </div>

      {/* Unsaved Live Lookup Preview Card (only when not already saved into the table below) */}
      {showUnsavedLiveSummaryCard && liveResult && liveResult.record && (
        <div className="surface-card overflow-hidden border-emerald-700/25">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-champagne/25 bg-midnight px-5 py-4 text-ivory">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
                {liveResult.record.court_name} &bull; Live Portal Sync
              </p>
              <h3 className="mt-0.5 font-serif text-lg font-medium text-ivory">
                {liveResult.record.case_title ||
                  `Case No. ${liveResult.record.case_number} / ${liveResult.record.case_year}`}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {liveResult.officialPortalUrl && (
                <a
                  href={liveResult.officialPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-sm border border-white/20 px-3 py-1.5 text-[11px] font-medium text-ivory/90 hover:border-champagne hover:text-champagne"
                >
                  Official Portal
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setLiveResult(null)}
                aria-label="Dismiss live lookup card"
                className="rounded-sm p-1 text-ivory/70 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-4 bg-emerald-50/40 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-mutedslate">
                Petitioner vs. Respondent
              </p>
              <p className="mt-1 text-xs font-semibold text-midnight">
                {liveResult.record.petitioner_vs_respondent || "—"}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-mutedslate">
                <CalendarClock className="h-3 w-3 text-champagne" />
                Hearing Date
              </p>
              <p className="mt-1 font-data text-xs font-semibold text-midnight">
                {liveResult.record.next_hearing_date || "—"}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-mutedslate">
                <Gavel className="h-3 w-3 text-champagne" />
                Bench / Judge
              </p>
              <p className="mt-1 text-xs font-semibold text-midnight">
                {liveResult.record.bench_judge || "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-mutedslate">
                Status / Short Result
              </p>
              <p className="mt-1 text-xs font-semibold text-midnight">
                {liveResult.record.case_status || "—"}
              </p>
            </div>
          </div>

          {liveResult.additionalMatches &&
            liveResult.additionalMatches.length > 0 && (
              <div className="border-t border-midnight/10 bg-white px-5 py-4">
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                  Related Applications / Matching Entries (
                  {liveResult.additionalMatches.length})
                </p>
                <div className="overflow-x-auto rounded-sm border border-midnight/10">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-midnight/10 bg-ivory/80 text-[10px] uppercase tracking-wider text-mutedslate">
                        <th className="px-3 py-2">Case / CM #</th>
                        <th className="px-3 py-2">Parties</th>
                        <th className="px-3 py-2">Bench / Judge</th>
                        <th className="px-3 py-2">Hearing Date</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-midnight/10">
                      {liveResult.additionalMatches.map((m, idx) => (
                        <tr key={`${m.caseTitle}-${idx}`}>
                          <td className="px-3 py-2 font-data font-semibold text-midnight">
                            {m.caseTitle}
                          </td>
                          <td className="px-3 py-2 text-midnight">
                            {m.petitionerVsRespondent}
                          </td>
                          <td className="px-3 py-2 text-mutedslate">
                            {m.benchJudge}
                          </td>
                          <td className="px-3 py-2 font-data text-midnight">
                            {m.hearingDate}
                          </td>
                          <td className="px-3 py-2 text-midnight">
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
      )}

      {/* Related Applications / Extra Matching Entries (shown without repeating the main case already in the table) */}
      {showRelatedMatchesOnlyCard && liveResult && liveResult.additionalMatches && (
        <div className="surface-card overflow-hidden border-champagne/30 bg-white px-5 py-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
              Related Applications / Matching Entries (
              {liveResult.additionalMatches.length})
            </p>
            <button
              type="button"
              onClick={() => setLiveResult(null)}
              aria-label="Dismiss related entries"
              className="rounded-sm p-1 text-mutedslate hover:bg-ivory hover:text-midnight"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-x-auto rounded-sm border border-midnight/10">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-midnight/10 bg-ivory/80 text-[10px] uppercase tracking-wider text-mutedslate">
                  <th className="px-3 py-2">Case / CM #</th>
                  <th className="px-3 py-2">Parties</th>
                  <th className="px-3 py-2">Bench / Judge</th>
                  <th className="px-3 py-2">Hearing Date</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-midnight/10">
                {liveResult.additionalMatches.map((m, idx) => (
                  <tr key={`${m.caseTitle}-${idx}`}>
                    <td className="px-3 py-2 font-data font-semibold text-midnight">
                      {m.caseTitle}
                    </td>
                    <td className="px-3 py-2 text-midnight">
                      {m.petitionerVsRespondent}
                    </td>
                    <td className="px-3 py-2 text-mutedslate">
                      {m.benchJudge}
                    </td>
                    <td className="px-3 py-2 font-data text-midnight">
                      {m.hearingDate}
                    </td>
                    <td className="px-3 py-2 text-midnight">
                      {m.caseStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Direct Browser Live LHC Portal Viewer for Admin when Hostinger IP is geo-blocked */}
      {liveResult &&
        !liveResult.found &&
        liveLookupContext &&
        isLhcForumCode(liveLookupContext.courtCode) &&
        ["timeout", "http_error", "host_geo_blocked", "captcha_or_blocked"].includes(
          liveResult.reason
        ) && (
          <LhcDirectPortalViewer
            compact
            courtCode={liveLookupContext.courtCode}
            courtName={
              COURTS.find((c) => c.code === liveLookupContext.courtCode)?.name ??
              "Lahore High Court"
            }
            query={liveLookupContext.query}
            fallbackYear={liveResult.parsedYear}
            onAddManually={() =>
              openCreate({
                court: liveLookupContext.courtCode,
                number: liveResult.parsedCaseNumber,
                year: liveResult.parsedYear,
                portalUrl: liveResult.officialPortalUrl,
              })
            }
            onDismiss={() => setLiveResult(null)}
          />
        )}

      {/* Live Court Lookup Not-Found / CAPTCHA Notice */}
      {liveResult &&
        !liveResult.found &&
        !(
          liveLookupContext &&
          isLhcForumCode(liveLookupContext.courtCode) &&
          ["timeout", "http_error", "host_geo_blocked", "captcha_or_blocked"].includes(
            liveResult.reason
          )
        ) && (
        <div className="surface-card flex flex-col gap-4 border-amber-700/25 bg-amber-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div>
              <p className="text-sm font-semibold text-midnight">
                Live Portal Result ({liveResult.parsedCaseNumber}/
                {liveResult.parsedYear})
              </p>
              <p className="mt-1 text-xs leading-relaxed text-midnight/80">
                {liveResult.message}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {liveResult.officialPortalUrl && (
              <a
                href={liveResult.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-navy px-3.5 py-2 text-[11px]"
              >
                Open Official Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                openCreate({
                  court:
                    courtFilter !== "all" ? (courtFilter as CourtCode) : "LHC",
                  number: liveResult.parsedCaseNumber,
                  year: liveResult.parsedYear,
                  portalUrl: liveResult.officialPortalUrl,
                })
              }
              className="btn-navy px-3.5 py-2 text-[11px]"
            >
              <Plus className="h-3.5 w-3.5 text-champagne" />
              Add Manually
            </button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No Tracked Cases Registered"
            description="Search any Lahore High Court or Supreme Court active cause-list case above to fetch and track it live, or add a clerk-maintained court matter manually."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                {search.trim() && (
                  <button
                    type="button"
                    disabled={fetchingLive}
                    onClick={() =>
                      runLiveCourtFetch(
                        courtFilter !== "all"
                          ? (courtFilter as CourtCode)
                          : "LHC",
                        search
                      )
                    }
                    className="btn-gold"
                  >
                    <Globe className="h-4 w-4" />
                    Fetch &ldquo;{search.trim()}&rdquo; Live
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openCreate()}
                  className="btn-navy"
                >
                  <Plus className="h-4 w-4 text-champagne" />
                  Add First Tracked Case
                </button>
              </div>
            }
          />
        }
      />

      <Pagination
        currentPage={data.page}
        totalPages={data.totalPages}
        buildHref={buildPageHref}
      />

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Tracked Case"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div>
                <h2 className="font-serif text-xl font-medium">
                  {editing
                    ? "Update Tracked Court Case"
                    : "Register Tracked Court Case"}
                </h2>
                <p className="mt-0.5 text-xs text-ivory/65">
                  Fetch live details from supported portals or enter clerk-verified
                  case updates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="tc-court" className="form-label">
                    Court *
                  </label>
                  <select
                    id="tc-court"
                    value={courtCode}
                    onChange={(e) => setCourtCode(e.target.value as CourtCode)}
                    className="form-input"
                  >
                    {COURTS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="tc-num" className="form-label">
                    Case Number *
                  </label>
                  <input
                    id="tc-num"
                    required
                    value={caseNumber}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCaseNumber(val);
                      if (/\/\s*(\d{2}|\d{4})\s*$/.test(val)) {
                        const parsed = parseCaseNumberAndYear(val);
                        setCaseYear(parsed.caseYear);
                      }
                    }}
                    placeholder="e.g., 62386/26 or 12470"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="tc-year" className="form-label">
                    Case Year *
                  </label>
                  <input
                    id="tc-year"
                    required
                    maxLength={4}
                    value={caseYear}
                    onChange={(e) => setCaseYear(e.target.value)}
                    placeholder="2026"
                    className="form-input font-data"
                  />
                </div>
              </div>

              {/* Auto-Fill Live Button inside Modal */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-champagne/30 bg-ivory/70 px-3.5 py-2.5">
                <p className="text-xs text-mutedslate">
                  Auto-fill title, parties, hearing date, and bench from official
                  portal:
                </p>
                <button
                  type="button"
                  disabled={modalFetching || !caseNumber.trim()}
                  onClick={handleModalFetchLive}
                  className="btn-gold px-3.5 py-1.5 text-[11px]"
                >
                  {modalFetching ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Fetching...
                    </>
                  ) : (
                    <>
                      <Globe className="h-3.5 w-3.5" />
                      Fetch Live Details
                    </>
                  )}
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="tc-title" className="form-label">
                    Case Title
                  </label>
                  <input
                    id="tc-title"
                    value={caseTitle}
                    onChange={(e) => setCaseTitle(e.target.value)}
                    placeholder="Writ Petition — Regulatory Challenge"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="tc-parties" className="form-label">
                    Petitioner vs. Respondent
                  </label>
                  <input
                    id="tc-parties"
                    value={parties}
                    onChange={(e) => setParties(e.target.value)}
                    placeholder="ABC Ltd. vs. Province of Punjab"
                    className="form-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="tc-hearing" className="form-label">
                    Next Hearing Date
                  </label>
                  <input
                    id="tc-hearing"
                    value={nextHearingDate}
                    onChange={(e) => setNextHearingDate(e.target.value)}
                    placeholder="18 Jan 2027"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="tc-bench" className="form-label">
                    Bench / Judge
                  </label>
                  <input
                    id="tc-bench"
                    value={benchJudge}
                    onChange={(e) => setBenchJudge(e.target.value)}
                    placeholder="Single Bench — Court No. 4"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="tc-status" className="form-label">
                    Case Status
                  </label>
                  <input
                    id="tc-status"
                    value={caseStatus}
                    onChange={(e) => setCaseStatus(e.target.value)}
                    placeholder="Arguments / Stay Operating"
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tc-portal-url" className="form-label">
                  Verified Official Court Portal Link (Optional)
                </label>
                <input
                  id="tc-portal-url"
                  type="url"
                  value={sourcePortalUrl}
                  onChange={(e) => setSourcePortalUrl(e.target.value)}
                  placeholder="https://..."
                  className="form-input"
                />
              </div>

              <div>
                <label htmlFor="tc-notes" className="form-label">
                  Public Clerk Status Note (Optional)
                </label>
                <textarea
                  id="tc-notes"
                  rows={2}
                  value={clerkNotes}
                  onChange={(e) => setClerkNotes(e.target.value)}
                  placeholder="e.g., Adjourned for written reply; interim order continues."
                  className="form-input"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-midnight/10 pt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-outline-navy px-4 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-navy px-6 py-2.5"
                >
                  {saving ? "Saving..." : "Save Tracked Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Tracked Case Modal */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Preview Tracked Case"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    Tracked Case Preview — {previewTarget.case_number} / {previewTarget.case_year}
                  </p>
                  <h2 className="font-serif text-lg font-medium">
                    {previewTarget.case_title ||
                      previewTarget.petitioner_vs_respondent ||
                      previewTarget.court_name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                aria-label="Close preview"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <div className="grid gap-3 rounded-sm border border-midnight/10 bg-ivory/65 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Court / Forum
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.court_name}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Next Hearing Date
                  </p>
                  <p className="mt-1 font-data font-semibold text-midnight">
                    {previewTarget.next_hearing_date || "To be fixed"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Bench / Judge
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.bench_judge || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Status / Short Result
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.case_status || "—"}
                  </p>
                </div>
              </div>

              {previewTarget.petitioner_vs_respondent && (
                <div>
                  <p className="form-label">Parties</p>
                  <p className="rounded-sm border border-midnight/10 bg-ivory/40 p-3 text-midnight">
                    {previewTarget.petitioner_vs_respondent}
                  </p>
                </div>
              )}

              {previewTarget.clerk_notes && (
                <div>
                  <p className="form-label">Clerk Notes</p>
                  <p className="whitespace-pre-line rounded-sm border border-midnight/10 bg-ivory/40 p-3 text-midnight">
                    {previewTarget.clerk_notes}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  disabled={refreshingId === previewTarget.id}
                  onClick={() => handleRefresh(previewTarget)}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  <RefreshCw
                    className={
                      refreshingId === previewTarget.id
                        ? "h-3.5 w-3.5 animate-spin"
                        : "h-3.5 w-3.5 text-champagne"
                    }
                  />
                  Refresh Portal
                </button>
                <button
                  type="button"
                  onClick={() => printTrackedCase(previewTarget)}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  <Printer className="h-3.5 w-3.5 text-champagne" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewTarget;
                    setPreviewTarget(null);
                    openEdit(target);
                  }}
                  className="btn-navy px-5 py-2 text-[11px]"
                >
                  <Pencil className="h-3.5 w-3.5 text-champagne" />
                  Edit Case
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProtectedDeleteDialog
        open={Boolean(deleteTarget)}
        itemTitle={
          deleteTarget
            ? `${deleteTarget.case_number}/${deleteTarget.case_year} (${deleteTarget.court_name})`
            : ""
        }
        itemTypeLabel="Tracked Case"
        isLoading={deleting}
        onConfirmDelete={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
