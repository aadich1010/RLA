"use client";

import { CloudUpload, X, Loader2, ShieldCheck, FileJson, FileSpreadsheet } from "lucide-react";
import type { BackupPreviewResponse } from "@/lib/backup/types";
import { formatDateTime } from "@/lib/utils/format";

interface BackupRestoreModalProps {
  preview: BackupPreviewResponse | null;
  restoring: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function BackupRestoreModal({
  preview,
  restoring,
  onConfirm,
  onCancel,
}: BackupRestoreModalProps) {
  if (!preview) return null;

  const summaryItems = [
    { label: "RLA Cases", count: preview.counts.rlaCases },
    { label: "Tracked Cases", count: preview.counts.trackedCases },
    { label: "Inquiries", count: preview.counts.inquiries },
    { label: "Legal Videos", count: preview.counts.legalVideos },
    { label: "Deleted Cases", count: preview.counts.deletedRecords },
    { label: "Site Settings", count: preview.counts.siteSettings },
  ];

  const FormatIcon = preview.format === "json" ? FileJson : FileSpreadsheet;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Backup Restore"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-sm border border-champagne/30 bg-white shadow-editorial-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-midnight px-6 py-4 text-ivory">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/45 bg-[#0A2F26] text-[#12D88A]">
              <CloudUpload className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
                Chambers Data Restore
              </p>
              <h2 className="font-serif text-lg font-medium">
                Confirm Backup Upload
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={restoring}
            onClick={onCancel}
            aria-label="Close restore confirmation"
            className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 hover:text-ivory disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          <div className="flex items-center gap-3 rounded-sm border border-midnight/10 bg-ivory/75 px-4 py-3">
            <FormatIcon className="h-5 w-5 shrink-0 text-champagne" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-midnight">
                {preview.fileName}
              </p>
              <p className="font-data text-xs text-mutedslate">
                {preview.format === "json" ? "JSON Backup" : "Excel (.xlsx) Workbook"}
                {preview.exportedAt
                  ? ` • Exported ${formatDateTime(preview.exportedAt)}`
                  : ""}
              </p>
            </div>
            <span className="rounded-sm border border-emerald-700/25 bg-emerald-50 px-2.5 py-1 font-data text-xs font-semibold text-emerald-900">
              {preview.totalRecords} record{preview.totalRecords === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {summaryItems.map((item) => (
              <div
                key={item.label}
                className="rounded-sm border border-midnight/10 bg-white px-3 py-2.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate">
                  {item.label}
                </p>
                <p className="mt-1 font-data text-lg font-semibold text-midnight">
                  {item.count}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-sm border border-emerald-700/20 bg-emerald-50/70 px-3.5 py-3 text-xs leading-relaxed text-emerald-950">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <p>
              <strong>Safe Merge Restore:</strong> Matching records are updated by
              ID and new rows are added without deleting unrelated existing cases or
              data.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-midnight/10 pt-4">
            <button
              type="button"
              disabled={restoring}
              onClick={onCancel}
              className="btn-outline-navy px-4 py-2.5 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={restoring}
              onClick={onConfirm}
              className="inline-flex items-center gap-2 rounded-sm border border-emerald-500/40 bg-emerald-700 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {restoring ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Restoring...
                </>
              ) : (
                <>
                  <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  Restore Backup
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
