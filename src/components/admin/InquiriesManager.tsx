"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Search, Eye, Trash2, X, Mail, Phone, Clock } from "lucide-react";
import type { InquiryRow, InquiryStatus, PaginatedResult } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import {
  deleteInquiryAction,
  updateInquiryStatusAction,
} from "@/actions/inquiries";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

const STATUS_BADGE: Record<InquiryStatus, string> = {
  pending: "border-amber-600/30 bg-amber-50 text-amber-900",
  contacted: "border-blue-700/30 bg-blue-50 text-blue-900",
  closed: "border-emerald-700/30 bg-emerald-50 text-emerald-900",
};

interface InquiriesManagerProps {
  data: PaginatedResult<InquiryRow>;
  activeStatus: InquiryStatus | "all";
  initialSearch: string;
}

export function InquiriesManager({
  data,
  activeStatus,
  initialSearch,
}: InquiriesManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [selected, setSelected] = useState<InquiryRow | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>("pending");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InquiryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  function navigate(nextSearch: string, nextStatus: InquiryStatus | "all") {
    const qs = new URLSearchParams();
    if (nextSearch.trim()) qs.set("search", nextSearch.trim());
    if (nextStatus !== "all") qs.set("status", nextStatus);
    const str = qs.toString();
    startTransition(() => {
      router.push(str ? `/admin/inquiries?${str}` : "/admin/inquiries");
    });
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    const str = qs.toString();
    return str ? `/admin/inquiries?${str}` : "/admin/inquiries";
  }

  function openDetail(row: InquiryRow) {
    setSelected(row);
    setEditStatus(row.status);
    setEditNotes(row.internal_notes ?? "");
  }

  async function handleSaveStatus() {
    if (!selected) return;
    setSaving(true);
    const res = await updateInquiryStatusAction({
      id: selected.id,
      status: editStatus,
      internalNotes: editNotes,
    });
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Failed to update inquiry.");
      return;
    }

    toast.success("Inquiry updated.");
    setSelected(null);
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteInquiryAction(deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete inquiry.");
      return;
    }

    toast.success("Inquiry permanently removed.");
    setDeleteTarget(null);
    if (selected?.id === deleteTarget.id) setSelected(null);
    router.refresh();
  }

  const columns: DataTableColumn<InquiryRow>[] = [
    {
      key: "client",
      header: "Client",
      render: (row) => (
        <div>
          <p className="font-semibold text-midnight">{row.full_name}</p>
          <p className="font-data text-xs text-mutedslate">{row.phone}</p>
          {row.email && <p className="text-xs text-mutedslate">{row.email}</p>}
        </div>
      ),
    },
    {
      key: "practice",
      header: "Practice Area",
      render: (row) => (
        <span className="text-xs font-medium text-midnight/85">
          {row.practice_area || "General Inquiry"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={cn(
            "inline-block rounded-sm border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider",
            STATUS_BADGE[row.status]
          )}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: "created",
      header: "Submitted",
      render: (row) => (
        <span className="font-data text-xs text-mutedslate">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => openDetail(row)}
            className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-ivory px-2.5 py-1.5 text-xs font-medium text-midnight hover:border-champagne hover:text-champagne"
          >
            <Eye className="h-3.5 w-3.5" />
            Review
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete inquiry from ${row.full_name}`}
            className="inline-flex items-center justify-center rounded-sm border border-red-900/15 p-1.5 text-red-800 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const statusTabs: Array<{ value: InquiryStatus | "all"; label: string }> = [
    { value: "all", label: "All Inquiries" },
    { value: "pending", label: "Pending" },
    { value: "contacted", label: "Contacted" },
    { value: "closed", label: "Closed" },
  ];

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => navigate(search, tab.value)}
              className={cn(
                "rounded-sm border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors",
                activeStatus === tab.value
                  ? "border-midnight bg-midnight text-ivory"
                  : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(search, activeStatus);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client or phone..."
              className="form-input py-2 pl-9 text-xs sm:w-64"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="btn-navy px-4 py-2 text-[11px]"
          >
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No Consultation Inquiries Found"
            description="Client inquiries submitted through the public consultation form will appear here for confidential review."
          />
        }
      />

      <Pagination
        currentPage={data.page}
        totalPages={data.totalPages}
        buildHref={buildPageHref}
      />

      {/* Inquiry Detail & Status Update Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Inquiry Details"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-start justify-between border-b border-midnight/10 bg-midnight px-6 py-5 text-ivory">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  Consultation Record
                </p>
                <h2 className="mt-1 font-serif text-xl font-medium">
                  {selected.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="rounded-sm p-1 text-ivory/70 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="grid gap-4 rounded-sm border border-midnight/10 bg-ivory/70 p-4 text-sm sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-champagne" />
                  <span className="font-data font-medium">{selected.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-champagne" />
                  <span>{selected.email || "Not provided"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-champagne" />
                  <span className="font-data text-xs text-mutedslate">
                    {formatDateTime(selected.created_at)}
                  </span>
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-midnight">
                  {selected.practice_area || "General Inquiry"}
                </div>
              </div>

              <div>
                <p className="form-label">Client Message</p>
                <div className="whitespace-pre-wrap rounded-sm border border-midnight/10 bg-ivory/50 p-4 text-sm leading-relaxed text-midnight">
                  {selected.message}
                </div>
              </div>

              <div className="grid gap-4 border-t border-midnight/10 pt-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="inq-status-select" className="form-label">
                    Workflow Status
                  </label>
                  <select
                    id="inq-status-select"
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as InquiryStatus)
                    }
                    className="form-input"
                  >
                    <option value="pending">Pending</option>
                    <option value="contacted">Contacted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="inq-internal-notes" className="form-label">
                  Internal Counsel / Clerk Notes
                </label>
                <textarea
                  id="inq-internal-notes"
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Record consultation outcome, follow-up schedule, or conflict check notes..."
                  className="form-input"
                />
              </div>

              <div className="flex items-center justify-between border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selected)}
                  className="text-xs font-semibold uppercase tracking-wider text-red-800 hover:underline"
                >
                  Delete Inquiry
                </button>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="btn-outline-navy px-4 py-2.5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveStatus}
                    disabled={saving}
                    className="btn-navy px-5 py-2.5"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Consultation Inquiry"
        description={`Are you sure you want to permanently remove the inquiry from "${deleteTarget?.full_name}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
