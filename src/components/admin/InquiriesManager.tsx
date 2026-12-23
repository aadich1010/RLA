import { useState, useTransition } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Search, X, Mail, Phone, Clock, Plus, Scale, Printer, Pencil } from "lucide-react";
import type { InquiryRow, InquiryStatus, PaginatedResult } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionMatrix } from "@/components/admin/RowActionMatrix";
import { ProtectedDeleteDialog } from "@/components/admin/ProtectedDeleteDialog";
import {
  createInquiryApi,
  deleteInquiryApi,
  updateInquiryStatusApi,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { PRACTICE_AREA_NAMES } from "@/config/practice-areas";
import { formatDateTime } from "@/lib/utils/format";
import { printDetailSheet } from "@/lib/utils/print";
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
  const navigateTo = useNavigate();
  const [searchParams] = useSearchParams();
  const { bumpDataRevision } = useAdminAuth();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [previewTarget, setPreviewTarget] = useState<InquiryRow | null>(null);
  const [selected, setSelected] = useState<InquiryRow | null>(null);
  const [editStatus, setEditStatus] = useState<InquiryStatus>("pending");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InquiryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Add Inquiry modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPracticeArea, setNewPracticeArea] = useState("");
  const [newStatus, setNewStatus] = useState<InquiryStatus>("pending");
  const [newMessage, setNewMessage] = useState("");
  const [newInternalNotes, setNewInternalNotes] = useState("");

  function openCreateModal() {
    setNewFullName("");
    setNewPhone("");
    setNewEmail("");
    setNewPracticeArea("");
    setNewStatus("pending");
    setNewMessage("");
    setNewInternalNotes("");
    setCreateOpen(true);
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const res = await createInquiryApi({
        fullName: newFullName,
        phone: newPhone,
        email: newEmail,
        practiceArea: newPracticeArea,
        status: newStatus,
        message: newMessage,
        internalNotes: newInternalNotes,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to add inquiry.");
        return;
      }

      toast.success("Consultation inquiry added successfully.");
      setCreateOpen(false);
      bumpDataRevision();
    } finally {
      setCreating(false);
    }
  }

  function navigate(nextSearch: string, nextStatus: InquiryStatus | "all") {
    const qs = new URLSearchParams();
    if (nextSearch.trim()) qs.set("search", nextSearch.trim());
    if (nextStatus !== "all") qs.set("status", nextStatus);
    const str = qs.toString();
    startTransition(() => {
      navigateTo(str ? `/admin/inquiries?${str}` : "/admin/inquiries");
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
    if (!selected || saving) return;
    setSaving(true);
    try {
      const res = await updateInquiryStatusApi({
        id: selected.id,
        status: editStatus,
        internalNotes: editNotes,
      });

      if (!res.success) {
        toast.error(res.error || "Failed to update inquiry.");
        return;
      }

      toast.success("Inquiry updated.");
      setSelected(null);
      bumpDataRevision();
    } finally {
      setSaving(false);
    }
  }

  function printInquiry(row: InquiryRow) {
    printDetailSheet({
      documentTitle: `Consultation Inquiry - ${row.full_name}`,
      heading: `Client Consultation Inquiry — ${row.full_name}`,
      docketLabel: "Client Inquiries",
      rows: [
        { label: "Client Name", value: row.full_name },
        { label: "Phone", value: row.phone },
        { label: "Email Address", value: row.email || "Not provided" },
        { label: "Practice Area", value: row.practice_area || "General Inquiry" },
        { label: "Status", value: row.status.toUpperCase() },
        { label: "Submitted", value: formatDateTime(row.created_at) },
        { label: "Client Message", value: row.message, preWrap: true },
        { label: "Internal Counsel Notes", value: row.internal_notes, preWrap: true },
      ],
    });
  }

  async function handleConfirmDelete(verifiedPassword: string) {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteInquiryApi(deleteTarget.id, verifiedPassword);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete inquiry.");
      return;
    }

    toast.success("Inquiry moved to Deleted Cases folder.");
    setDeleteTarget(null);
    if (selected?.id === deleteTarget.id) setSelected(null);
    if (previewTarget?.id === deleteTarget.id) setPreviewTarget(null);
    bumpDataRevision();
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
      className: "text-right whitespace-nowrap",
      render: (row) => (
        <RowActionMatrix
          itemLabel={`inquiry from ${row.full_name}`}
          onPreview={() => setPreviewTarget(row)}
          onEdit={() => openDetail(row)}
          onPrint={() => printInquiry(row)}
          onDelete={() => setDeleteTarget(row)}
          editLabel="Edit / Update Status"
        />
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
      {/* Filter Toolbar + Add Inquiry */}
      <div className="surface-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => navigate(search, tab.value)}
              className={cn(
                "rounded-sm border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all duration-200",
                activeStatus === tab.value
                  ? "border-midnight bg-midnight text-ivory"
                  : "border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
                className="form-input py-2 pl-9 text-xs sm:w-56"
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

          <button
            type="button"
            onClick={openCreateModal}
            className="btn-navy px-4 py-2 text-[11px]"
          >
            <Plus className="h-4 w-4 text-champagne" />
            Add Inquiry
          </button>
        </div>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No Consultation Inquiries Found"
            description="Client inquiries submitted through the public consultation form or logged manually by chambers staff will appear here."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="btn-navy"
              >
                <Plus className="h-4 w-4 text-champagne" />
                Add Inquiry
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

      {/* Add Consultation Inquiry Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add Consultation Inquiry"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="font-serif text-xl font-medium">
                  Add New Consultation Inquiry
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-inq-name" className="form-label">
                    Client Full Name
                  </label>
                  <input
                    id="new-inq-name"
                    required
                    minLength={2}
                    maxLength={160}
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="e.g., Muhammad Tariq"
                    className="form-input"
                  />
                </div>

                <div>
                  <label htmlFor="new-inq-phone" className="form-label">
                    Phone Number
                  </label>
                  <input
                    id="new-inq-phone"
                    required
                    minLength={7}
                    maxLength={40}
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="e.g., +92 300 1234567"
                    className="form-input font-data"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-inq-email" className="form-label">
                    Email Address (Optional)
                  </label>
                  <input
                    id="new-inq-email"
                    type="email"
                    maxLength={254}
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g., client@example.com"
                    className="form-input"
                  />
                </div>

                <div>
                  <label htmlFor="new-inq-practice" className="form-label">
                    Practice Area
                  </label>
                  <select
                    id="new-inq-practice"
                    value={newPracticeArea}
                    onChange={(e) => setNewPracticeArea(e.target.value)}
                    className="form-input"
                  >
                    <option value="">General Inquiry</option>
                    {PRACTICE_AREA_NAMES.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="new-inq-status" className="form-label">
                  Workflow Status
                </label>
                <select
                  id="new-inq-status"
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as InquiryStatus)
                  }
                  className="form-input"
                >
                  <option value="pending">Pending</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label htmlFor="new-inq-message" className="form-label">
                  Client Matter / Inquiry Details
                </label>
                <textarea
                  id="new-inq-message"
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={4}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Summarize the client's legal matter, court forum, or consultation request..."
                  className="form-input"
                />
              </div>

              <div>
                <label htmlFor="new-inq-notes" className="form-label">
                  Internal Counsel / Clerk Notes (Optional)
                </label>
                <textarea
                  id="new-inq-notes"
                  maxLength={3000}
                  rows={2}
                  value={newInternalNotes}
                  onChange={(e) => setNewInternalNotes(e.target.value)}
                  placeholder="Walk-in / phone call source, appointment time, or conflict check notes..."
                  className="form-input"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-midnight/10 pt-5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="btn-outline-navy px-4 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-navy px-6 py-2.5"
                >
                  {creating ? "Saving Inquiry..." : "Save Inquiry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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

      {/* Preview Inquiry Modal */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Preview Consultation Inquiry"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-start justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    Inquiry Preview
                  </p>
                  <h2 className="font-serif text-lg font-medium">
                    {previewTarget.full_name}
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
              <div className="grid gap-3 rounded-sm border border-midnight/10 bg-ivory/70 p-4 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-champagne" />
                  <span className="font-data font-medium">{previewTarget.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-champagne" />
                  <span>{previewTarget.email || "Not provided"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-champagne" />
                  <span className="font-data text-xs text-mutedslate">
                    {formatDateTime(previewTarget.created_at)}
                  </span>
                </div>
                <div className="text-xs font-semibold uppercase tracking-wider text-midnight">
                  {previewTarget.practice_area || "General Inquiry"} • {previewTarget.status}
                </div>
              </div>

              <div>
                <p className="form-label">Client Message</p>
                <div className="whitespace-pre-wrap rounded-sm border border-midnight/10 bg-ivory/50 p-4 text-sm leading-relaxed text-midnight">
                  {previewTarget.message}
                </div>
              </div>

              {previewTarget.internal_notes && (
                <div>
                  <p className="form-label">Internal Counsel / Clerk Notes</p>
                  <div className="whitespace-pre-wrap rounded-sm border border-champagne/30 bg-ivory/40 p-3.5 text-sm text-midnight">
                    {previewTarget.internal_notes}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  onClick={() => printInquiry(previewTarget)}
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
                    openDetail(target);
                  }}
                  className="btn-navy px-5 py-2 text-[11px]"
                >
                  <Pencil className="h-3.5 w-3.5 text-champagne" />
                  Edit / Update
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProtectedDeleteDialog
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.full_name || "Inquiry"}
        itemTypeLabel="Consultation Inquiry"
        isLoading={deleting}
        onConfirmDelete={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
