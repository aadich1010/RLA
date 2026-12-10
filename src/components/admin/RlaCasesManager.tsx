"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  CheckCircle2,
  UserCheck,
  Globe,
  ExternalLink,
  CalendarClock,
  Gavel,
  Loader2,
} from "lucide-react";
import type {
  CourtCode,
  PaginatedResult,
  RlaCaseRow,
  TrackedCaseSourceType,
} from "@/types";
import { COURTS } from "@/config/courts";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import {
  deleteRlaCaseAction,
  fetchLiveRlaCaseDetailsAction,
  refreshRlaCaseAction,
  saveRlaCaseAction,
} from "@/actions/rla-cases";
import { formatDateTime, parseCaseNumberAndYear } from "@/lib/utils/format";

interface RlaCasesManagerProps {
  data: PaginatedResult<RlaCaseRow>;
  initialSearch: string;
  initialCourt: string;
  syncWorkerOnline?: boolean;
}

export function RlaCasesManager({
  data,
  initialSearch,
  initialCourt,
  syncWorkerOnline = false,
}: RlaCasesManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [courtFilter, setCourtFilter] = useState(initialCourt);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RlaCaseRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalFetching, setModalFetching] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RlaCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal form fields (matching the Tracked Court Case form)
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
  const [sourceType, setSourceType] = useState<TrackedCaseSourceType>("manual");

  function openCreate() {
    setEditing(null);
    setCourtCode(
      courtFilter !== "all" ? (courtFilter as CourtCode) : "LHC"
    );
    setCaseNumber("");
    setCaseYear(String(new Date().getFullYear()));
    setCaseTitle("");
    setParties("");
    setNextHearingDate("");
    setBenchJudge("");
    setCaseStatus("Pending / Fixed for Hearing");
    setSourcePortalUrl("");
    setClerkNotes("");
    setSourceType("manual");
    setModalOpen(true);
  }

  function openEdit(row: RlaCaseRow) {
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
    setSourceType(row.source_type);
    setModalOpen(true);
  }

  function applyFilter(nextSearch: string, nextCourt: string) {
    const qs = new URLSearchParams();
    if (nextSearch.trim()) qs.set("search", nextSearch.trim());
    if (nextCourt && nextCourt !== "all") qs.set("court", nextCourt);
    startTransition(() => {
      router.push(
        qs.toString() ? `/admin/rla-cases?${qs.toString()}` : "/admin/rla-cases"
      );
    });
  }

  function handleToolbarSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilter(search, courtFilter);
  }

  async function handleModalFetchLive() {
    if (!caseNumber.trim()) {
      toast.error("Enter a case number first to fetch live details.");
      return;
    }

    setModalFetching(true);
    const res = await fetchLiveRlaCaseDetailsAction({
      courtCode,
      caseNumber,
      caseYear,
    });
    setModalFetching(false);

    if (!res.success || !res.data) {
      toast.error(res.error || "Live lookup failed.");
      return;
    }

    if (res.data.found && res.data.details) {
      setCaseNumber(res.data.parsedCaseNumber);
      setCaseYear(res.data.parsedYear);
      if (res.data.details.caseTitle) setCaseTitle(res.data.details.caseTitle);
      if (res.data.details.petitionerVsRespondent) {
        setParties(res.data.details.petitionerVsRespondent);
      }
      if (res.data.details.nextHearingDate) {
        setNextHearingDate(res.data.details.nextHearingDate);
      }
      if (res.data.details.benchJudge) {
        setBenchJudge(res.data.details.benchJudge);
      }
      if (res.data.details.caseStatus) {
        setCaseStatus(res.data.details.caseStatus);
      }
      if (res.data.officialPortalUrl) {
        setSourcePortalUrl(res.data.officialPortalUrl);
      }
      setSourceType("court_portal");
      toast.success(res.data.message);
    } else {
      toast.info(res.data.message);
      if (res.data.officialPortalUrl && !sourcePortalUrl) {
        setSourcePortalUrl(res.data.officialPortalUrl);
      }
    }
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    return qs.toString() ? `/admin/rla-cases?${qs.toString()}` : "/admin/rla-cases";
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveRlaCaseAction({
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
      sourceType,
    });
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Failed to save RLA case.");
      return;
    }

    toast.success(
      editing ? "RLA case updated successfully." : "New RLA case added to Rehmat Law Associates docket."
    );
    setModalOpen(false);
    router.refresh();
  }

  async function handleRefresh(row: RlaCaseRow) {
    setRefreshingId(row.id);
    const res = await refreshRlaCaseAction(row.id);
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
    router.refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteRlaCaseAction(deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete RLA case.");
      return;
    }
    toast.success("RLA case removed.");
    setDeleteTarget(null);
    router.refresh();
  }

  const columns: DataTableColumn<RlaCaseRow>[] = [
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
              Clerk Entry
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
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleRefresh(row)}
            disabled={refreshingId === row.id}
            title="Refresh live from official court portal"
            className="inline-flex items-center justify-center rounded-sm border border-midnight/15 bg-white p-1.5 text-midnight hover:border-champagne hover:text-champagne disabled:opacity-50"
          >
            <RefreshCw
              className={
                refreshingId === row.id ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"
              }
            />
          </button>
          <button
            type="button"
            onClick={() => openEdit(row)}
            className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-ivory px-2.5 py-1.5 text-xs font-medium text-midnight hover:border-champagne hover:text-champagne"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete RLA case ${row.case_number}`}
            className="inline-flex items-center justify-center rounded-sm border border-red-900/15 p-1.5 text-red-800 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar: Court Filter, Search & Add New RLA Case */}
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
                applyFilter(search, e.target.value);
              }}
              aria-label="Filter RLA cases by court"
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
                placeholder="Search case no., title, parties, bench..."
                className="form-input py-2 pl-9 text-xs sm:w-72"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn-outline-navy px-4 py-2 text-[11px]"
            >
              Search
            </button>

            {(search || courtFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCourtFilter("all");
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
            onClick={openCreate}
            className="btn-navy px-5 py-2.5"
          >
            <Plus className="h-4 w-4 text-champagne" />
            Add New RLA Case
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-mutedslate">
          <p>
            <strong className="text-midnight">Rehmat Law Associates Docket:</strong>{" "}
            Showing{" "}
            <span className="font-data font-semibold text-midnight">
              {data.total}
            </span>{" "}
            {data.total === 1 ? "added case" : "added cases"} across Lahore High
            Court (Principal Seat, Multan &amp; Rawalpindi Benches), Supreme
            Court, District/Session/Civil, Model Town, Judicial Complex, and
            Cooperative Courts.
          </p>
          {syncWorkerOnline && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-emerald-700/25 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Pakistan Court Sync Online
            </span>
          )}
        </div>
      </div>

      {/* Added RLA Cases List */}
      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No RLA Cases Added Yet"
            description="Add cases handled by Rehmat Law Associates here. Fetch live details automatically from Lahore High Court (including Multan & Rawalpindi Benches) and Supreme Court, or record matters for District, Session, Civil, Model Town, Judicial Complex, and Cooperative Courts."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="btn-navy"
              >
                <Plus className="h-4 w-4 text-champagne" />
                Add New RLA Case
              </button>
            }
          />
        }
      />

      <Pagination
        currentPage={data.page}
        totalPages={data.totalPages}
        buildHref={buildPageHref}
      />

      {/* Add / Update RLA Case Modal (Exact Form Layout) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Manage RLA Case"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div>
                <h2 className="font-serif text-xl font-medium">
                  {editing ? "Update RLA Case" : "Add New RLA Case"}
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
                  <label htmlFor="rla-court" className="form-label">
                    Court *
                  </label>
                  <select
                    id="rla-court"
                    value={courtCode}
                    onChange={(e) => {
                      setCourtCode(e.target.value as CourtCode);
                      setSourceType("manual");
                    }}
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
                  <label htmlFor="rla-num" className="form-label">
                    Case Number *
                  </label>
                  <input
                    id="rla-num"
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
                    placeholder="e.g., CM/1/71953 or 62386/26"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="rla-year" className="form-label">
                    Case Year *
                  </label>
                  <input
                    id="rla-year"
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
                  <label htmlFor="rla-title" className="form-label">
                    Case Title
                  </label>
                  <input
                    id="rla-title"
                    value={caseTitle}
                    onChange={(e) => setCaseTitle(e.target.value)}
                    placeholder="Writ Petition — Regulatory Challenge"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="rla-parties" className="form-label">
                    Petitioner vs. Respondent
                  </label>
                  <input
                    id="rla-parties"
                    value={parties}
                    onChange={(e) => setParties(e.target.value)}
                    placeholder="ABC Ltd. vs. Province of Punjab"
                    className="form-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="rla-hearing" className="form-label">
                    Next Hearing Date
                  </label>
                  <input
                    id="rla-hearing"
                    value={nextHearingDate}
                    onChange={(e) => setNextHearingDate(e.target.value)}
                    placeholder="18 Jan 2027"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="rla-bench" className="form-label">
                    Bench / Judge
                  </label>
                  <input
                    id="rla-bench"
                    value={benchJudge}
                    onChange={(e) => setBenchJudge(e.target.value)}
                    placeholder="Single Bench — Court No. 4"
                    className="form-input"
                  />
                </div>
                <div>
                  <label htmlFor="rla-status" className="form-label">
                    Case Status
                  </label>
                  <input
                    id="rla-status"
                    value={caseStatus}
                    onChange={(e) => setCaseStatus(e.target.value)}
                    placeholder="Arguments / Stay Operating"
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rla-portal-url" className="form-label">
                  Verified Official Court Portal Link (Optional)
                </label>
                <input
                  id="rla-portal-url"
                  type="url"
                  value={sourcePortalUrl}
                  onChange={(e) => setSourcePortalUrl(e.target.value)}
                  placeholder="https://..."
                  className="form-input"
                />
              </div>

              <div>
                <label htmlFor="rla-notes" className="form-label">
                  Public Clerk Status Note (Optional)
                </label>
                <textarea
                  id="rla-notes"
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
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Update RLA Case"
                      : "Save RLA Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete RLA Case"
        description={`Remove case ${deleteTarget?.case_number}/${deleteTarget?.case_year} (${deleteTarget?.court_name}) from Rehmat Law Associates RLA Cases?`}
        confirmLabel="Remove Case"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
