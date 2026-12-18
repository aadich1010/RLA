import { useState, useTransition } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Eye,
  FolderX,
  Printer,
  RotateCcw,
  Scale,
  Trash2,
  X,
  FileDown,
} from "lucide-react";
import type {
  DeletedRecordRow,
  DeletedRecordSourceTable,
  PaginatedResult,
} from "@/types";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProtectedDeleteDialog } from "@/components/admin/ProtectedDeleteDialog";
import {
  permanentlyDeleteRecordApi,
  restoreDeletedRecordApi,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { formatDateTime, formatShortDate } from "@/lib/utils/format";
import { printDetailSheet } from "@/lib/utils/print";
import {
  formatReferredBy,
  normalizePreviousHearingDates,
} from "@/lib/utils/rla-case";
import { cn } from "@/lib/utils/cn";

const SOURCE_LABELS: Record<DeletedRecordSourceTable, string> = {
  rla_cases: "RLA Case",
  tracked_cases: "Tracked Case",
  inquiries: "Inquiry",
  legal_videos: "Legal Video",
};

interface DeletedCasesManagerProps {
  data: PaginatedResult<DeletedRecordRow>;
  activeSource: DeletedRecordSourceTable | "all";
}

function getStringField(data: Record<string, unknown>, key: string): string | null {
  const val = data[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

export function DeletedCasesManager({
  data,
  activeSource,
}: DeletedCasesManagerProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { bumpDataRevision } = useAdminAuth();
  const [, startTransition] = useTransition();

  const [previewTarget, setPreviewTarget] = useState<DeletedRecordRow | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [purgeTarget, setPurgeTarget] = useState<DeletedRecordRow | null>(null);
  const [purging, setPurging] = useState(false);

  function switchSource(nextSource: DeletedRecordSourceTable | "all") {
    const qs = new URLSearchParams();
    if (nextSource !== "all") qs.set("source", nextSource);
    startTransition(() => {
      navigate(
        qs.toString()
          ? `/admin/deleted-cases?${qs.toString()}`
          : "/admin/deleted-cases"
      );
    });
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    return qs.toString()
      ? `/admin/deleted-cases?${qs.toString()}`
      : "/admin/deleted-cases";
  }

  async function handleRestore(row: DeletedRecordRow) {
    setRestoringId(row.id);
    const res = await restoreDeletedRecordApi(row.id);
    setRestoringId(null);

    if (!res.success) {
      toast.error(res.error || "Failed to restore record.");
      return;
    }

    toast.success(`"${row.title || "Record"}" restored back to ${SOURCE_LABELS[row.source_table]}s.`);
    if (previewTarget?.id === row.id) setPreviewTarget(null);
    bumpDataRevision();
  }

  async function handlePermanentDelete(verifiedPassword: string) {
    if (!purgeTarget) return;
    setPurging(true);
    const res = await permanentlyDeleteRecordApi(purgeTarget.id, verifiedPassword);
    setPurging(false);

    if (!res.success) {
      toast.error(res.error || "Failed to permanently delete record.");
      return;
    }

    toast.success("Record permanently removed from Deleted Cases folder.");
    setPurgeTarget(null);
    if (previewTarget?.id === purgeTarget.id) setPreviewTarget(null);
    bumpDataRevision();
  }

  function handlePrint(row: DeletedRecordRow) {
    const d = row.record_data ?? {};
    const prevDates = normalizePreviousHearingDates(
      d.previous_hearing_dates,
      getStringField(d, "previous_hearing_date")
    );
    const currDate = getStringField(d, "current_hearing_date");
    const nextDate = getStringField(d, "next_hearing_date");
    const referredBy = formatReferredBy(
      getStringField(d, "referred_by_name"),
      getStringField(d, "referred_by_phone")
    );

    printDetailSheet({
      documentTitle: `Deleted ${SOURCE_LABELS[row.source_table]} - ${row.title}`,
      heading: `Deleted ${SOURCE_LABELS[row.source_table]} — Archived Record`,
      docketLabel: "Deleted Cases Folder",
      rows: [
        { label: "Sr. No.", value: 1 },
        { label: "Case / Reference No.", value: row.case_number ?? "—" },
        { label: "Title / Name", value: row.title || "—" },
        { label: "Court / Area", value: row.court_name ?? "—" },
        { label: "Location / Bench", value: row.location ?? "—" },
        { label: "Referred By", value: referredBy ?? "—" },
        { label: "For", value: getStringField(d, "case_for") ?? "—" },
        {
          label: "Previous Dates of Hearing",
          value:
            prevDates.length > 0
              ? prevDates.map((dt) => formatShortDate(dt)).join("\n")
              : "—",
          preWrap: true,
        },
        {
          label: "Current Date of Hearing",
          value: currDate ? formatShortDate(currDate) : "—",
        },
        {
          label: "Next Date of Hearing",
          value: nextDate ? formatShortDate(nextDate) : "—",
        },
        {
          label: "Summary / Message",
          value:
            getStringField(d, "summary") ??
            getStringField(d, "message") ??
            getStringField(d, "description") ??
            "—",
          preWrap: true,
        },
        {
          label: "Outcome / Status",
          value:
            getStringField(d, "outcome") ??
            getStringField(d, "case_status") ??
            getStringField(d, "status") ??
            "—",
        },
        { label: "Deleted By", value: row.deleted_by_email ?? "Administrator" },
        { label: "Deleted On", value: formatDateTime(row.deleted_at) },
      ],
    });
  }

  const columns: DataTableColumn<DeletedRecordRow>[] = [
    {
      key: "serial",
      header: "Sr. No.",
      className: "w-14 px-3 whitespace-nowrap",
      render: (row) => (
        <span className="font-data text-xs font-medium text-midnight">
          {row.serial_number ?? "—"}
        </span>
      ),
    },
    {
      key: "source",
      header: "Folder Source",
      className: "px-3.5 whitespace-nowrap",
      render: (row) => (
        <span className="inline-flex items-center rounded-sm border border-champagne/40 bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
          {SOURCE_LABELS[row.source_table]}
        </span>
      ),
    },
    {
      key: "title",
      header: "Title & Reference",
      className: "px-3.5",
      render: (row) => (
        <div>
          <p className="font-semibold text-midnight">{row.title || "Untitled Record"}</p>
          <p className="mt-0.5 font-data text-xs text-mutedslate">
            {row.case_number || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "court",
      header: "Court & Location",
      className: "px-3.5",
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-midnight">{row.court_name || "—"}</p>
          <p className="text-xs text-mutedslate">{row.location || "—"}</p>
        </div>
      ),
    },
    {
      key: "deleted",
      header: "Deleted Info",
      className: "px-3.5 whitespace-nowrap",
      render: (row) => (
        <div>
          <p className="font-data text-xs font-medium text-midnight">
            {formatDateTime(row.deleted_at)}
          </p>
          <p className="text-[11px] text-mutedslate">
            {row.deleted_by_email || "Administrator"}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "px-3.5 text-right whitespace-nowrap",
      render: (row) => (
        <div className="inline-grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setPreviewTarget(row)}
            title="Preview"
            aria-label={`Preview deleted ${row.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={restoringId === row.id}
            onClick={() => handleRestore(row)}
            title="Restore Record"
            aria-label={`Restore ${row.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-emerald-700/25 bg-emerald-50 text-emerald-900 hover:border-emerald-600 hover:bg-emerald-100 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handlePrint(row)}
            title="Print"
            aria-label={`Print deleted ${row.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPurgeTarget(row)}
            title="Permanently Delete"
            aria-label={`Permanently delete ${row.title}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-red-900/15 bg-white text-red-800 hover:border-red-400 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const tabs: Array<{ value: DeletedRecordSourceTable | "all"; label: string }> = [
    { value: "all", label: "All Deleted" },
    { value: "rla_cases", label: "RLA Cases" },
    { value: "tracked_cases", label: "Tracked Cases" },
    { value: "inquiries", label: "Inquiries" },
    { value: "legal_videos", label: "Videos" },
  ];

  const previewPdfUrl = previewTarget
    ? getStringField(previewTarget.record_data ?? {}, "pdf_url")
    : null;
  const previewVideoUrl = previewTarget
    ? getStringField(previewTarget.record_data ?? {}, "video_url")
    : null;

  return (
    <div className="space-y-6">
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/40 bg-midnight text-champagne">
              <FolderX className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-midnight">
                Deleted Cases Archive Folder ({data.total})
              </p>
              <p className="text-[11px] text-mutedslate">
                All password-verified deleted cases and records are safely moved here. You can preview, print, restore, or permanently purge them.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-midnight/10 pt-3">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => switchSource(tab.value)}
              className={cn(
                "rounded-sm border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-all duration-200",
                activeSource === tab.value
                  ? "border-midnight bg-midnight text-ivory"
                  : "border-midnight/15 bg-ivory text-midnight hover:border-champagne hover:bg-champagne/15"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="Deleted Cases Folder Is Empty"
            description="Any case or record deleted after the 3-step warning and admin password verification will be safely stored here."
          />
        }
      />

      <Pagination
        currentPage={data.page}
        totalPages={data.totalPages}
        buildHref={buildPageHref}
      />

      {/* Preview Archived Record Modal */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Preview Deleted Record"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    Deleted {SOURCE_LABELS[previewTarget.source_table]}
                  </p>
                  <h2 className="font-serif text-lg font-medium">
                    {previewTarget.title || "Archived Record"}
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
                    Original Sr. No. / Ref
                  </p>
                  <p className="mt-1 font-data font-semibold text-midnight">
                    {[
                      previewTarget.serial_number
                        ? `Sr. No. ${previewTarget.serial_number}`
                        : null,
                      previewTarget.case_number,
                    ]
                      .filter(Boolean)
                      .join(" • ") || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Court / Category
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.court_name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Location / Bench
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.location || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Deleted On
                  </p>
                  <p className="mt-1 font-data text-xs text-midnight">
                    {formatDateTime(previewTarget.deleted_at)}
                  </p>
                </div>
              </div>

              {(getStringField(previewTarget.record_data, "summary") ||
                getStringField(previewTarget.record_data, "message") ||
                getStringField(previewTarget.record_data, "description")) && (
                <div>
                  <p className="form-label">Summary / Details</p>
                  <div className="whitespace-pre-line rounded-sm border border-midnight/10 bg-ivory/40 p-3.5 text-sm leading-relaxed text-midnight">
                    {getStringField(previewTarget.record_data, "summary") ||
                      getStringField(previewTarget.record_data, "message") ||
                      getStringField(previewTarget.record_data, "description")}
                  </div>
                </div>
              )}

              {previewPdfUrl && (
                <div>
                  <a
                    href={previewPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline-navy px-4 py-2 text-[11px]"
                  >
                    <FileDown className="h-4 w-4 text-champagne" />
                    Open Attached PDF File
                  </a>
                </div>
              )}

              {previewVideoUrl && (
                <div className="aspect-video w-full overflow-hidden rounded-sm border border-midnight/15 bg-black">
                  <video
                    src={previewVideoUrl}
                    controls
                    preload="metadata"
                    playsInline
                    className="h-full w-full bg-black object-contain"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  onClick={() => handlePrint(previewTarget)}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  <Printer className="h-3.5 w-3.5 text-champagne" />
                  Print
                </button>
                <button
                  type="button"
                  disabled={restoringId === previewTarget.id}
                  onClick={() => handleRestore(previewTarget)}
                  className="btn-navy px-5 py-2 text-[11px]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-champagne" />
                  Restore Case
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProtectedDeleteDialog
        open={Boolean(purgeTarget)}
        itemTitle={purgeTarget?.title || "Archived Record"}
        itemTypeLabel={
          purgeTarget ? SOURCE_LABELS[purgeTarget.source_table] : "Record"
        }
        isPermanent
        isLoading={purging}
        onConfirmDelete={handlePermanentDelete}
        onCancel={() => setPurgeTarget(null)}
      />
    </div>
  );
}
