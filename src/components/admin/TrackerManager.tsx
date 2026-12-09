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
} from "lucide-react";
import type { CourtCode, PaginatedResult, TrackedCaseRow } from "@/types";
import { COURTS } from "@/config/courts";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import {
  deleteTrackedCaseAction,
  refreshTrackedCaseAction,
  saveTrackedCaseAction,
} from "@/actions/tracked-cases";
import { formatDateTime } from "@/lib/utils/format";

interface TrackerManagerProps {
  data: PaginatedResult<TrackedCaseRow>;
  initialSearch: string;
  initialCourt: string;
}

export function TrackerManager({
  data,
  initialSearch,
  initialCourt,
}: TrackerManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [courtFilter, setCourtFilter] = useState(initialCourt);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrackedCaseRow | null>(null);
  const [saving, setSaving] = useState(false);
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

  function openCreate() {
    setEditing(null);
    setCourtCode("LHC");
    setCaseNumber("");
    setCaseYear(String(new Date().getFullYear()));
    setCaseTitle("");
    setParties("");
    setNextHearingDate("");
    setBenchJudge("");
    setCaseStatus("Pending / Fixed for Hearing");
    setSourcePortalUrl("");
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
      router.push(
        qs.toString() ? `/admin/tracker?${qs.toString()}` : "/admin/tracker"
      );
    });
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
    const res = await saveTrackedCaseAction({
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
    router.refresh();
  }

  async function handleRefresh(row: TrackedCaseRow) {
    setRefreshingId(row.id);
    const res = await refreshTrackedCaseAction(row.id);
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
    const res = await deleteTrackedCaseAction(deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete tracked case.");
      return;
    }
    toast.success("Tracked case deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  const columns: DataTableColumn<TrackedCaseRow>[] = [
    {
      key: "identifier",
      header: "Court & Case No.",
      render: (row) => (
        <div>
          <p className="font-data text-sm font-semibold text-midnight">
            {row.case_number} / {row.case_year}
          </p>
          <p className="text-xs text-mutedslate">{row.court_name}</p>
        </div>
      ),
    },
    {
      key: "parties",
      header: "Title / Parties",
      render: (row) => (
        <div className="max-w-xs">
          <p className="truncate text-sm font-medium text-midnight">
            {row.case_title || row.petitioner_vs_respondent || "—"}
          </p>
          {row.case_title && row.petitioner_vs_respondent && (
            <p className="truncate text-xs text-mutedslate">
              {row.petitioner_vs_respondent}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "hearing",
      header: "Next Hearing & Bench",
      render: (row) => (
        <div>
          <p className="font-data text-xs font-semibold text-midnight">
            {row.next_hearing_date || "To be fixed"}
          </p>
          <p className="text-xs text-mutedslate">{row.bench_judge || "—"}</p>
        </div>
      ),
    },
    {
      key: "provenance",
      header: "Data Source & Sync",
      render: (row) => (
        <div>
          {row.source_type === "court_portal" ? (
            <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-700/25 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-900">
              <CheckCircle2 className="h-3 w-3" />
              Portal Sync
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-sm border border-champagne/40 bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
              <UserCheck className="h-3 w-3 text-champagne" />
              Manual Clerk
            </span>
          )}
          <p className="mt-1 font-data text-[11px] text-mutedslate">
            {formatDateTime(row.last_synced_at || row.updated_at)}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleRefresh(row)}
            disabled={refreshingId === row.id}
            title="Attempt live external court portal sync"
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
            aria-label={`Delete case ${row.case_number}`}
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
      <div className="surface-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilter(search, courtFilter);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <select
            value={courtFilter}
            onChange={(e) => {
              setCourtFilter(e.target.value);
              applyFilter(search, e.target.value);
            }}
            aria-label="Filter by court"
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
              placeholder="Case no., parties, bench..."
              className="form-input py-2 pl-9 text-xs sm:w-64"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="btn-outline-navy px-4 py-2 text-[11px]"
          >
            Search
          </button>
        </form>

        <button type="button" onClick={openCreate} className="btn-navy px-5 py-2.5">
          <Plus className="h-4 w-4 text-champagne" />
          Add Tracked Case
        </button>
      </div>

      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No Tracked Cases Registered"
            description="Add active client court matters here so clients can check their hearing dates, bench assignments, and clerk-verified updates on /track-case."
            action={
              <button type="button" onClick={openCreate} className="btn-navy">
                <Plus className="h-4 w-4 text-champagne" />
                Add First Tracked Case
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
                  {editing ? "Update Tracked Court Case" : "Register Tracked Court Case"}
                </h2>
                <p className="mt-0.5 text-xs text-ivory/65">
                  Manual updates are transparently labeled as Clerk-Maintained Records.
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
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder="e.g., 1234"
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
                <button type="submit" disabled={saving} className="btn-navy px-6 py-2.5">
                  {saving ? "Saving..." : "Save Tracked Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Tracked Case"
        description={`Remove case ${deleteTarget?.case_number}/${deleteTarget?.case_year} (${deleteTarget?.court_name}) from the tracking directory?`}
        confirmLabel="Remove Case"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
