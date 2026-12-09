"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  FileText,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import type { PaginatedResult, PastCaseRow } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { FileUploader } from "@/components/ui/FileUploader";
import {
  deletePastCaseAction,
  savePastCaseAction,
  togglePastCasePublishAction,
} from "@/actions/cases";
import { PRACTICE_AREA_NAMES } from "@/config/practice-areas";
import { COURT_NAME_LIST } from "@/config/courts";
import { cn } from "@/lib/utils/cn";

interface CasesManagerProps {
  data: PaginatedResult<PastCaseRow>;
  initialSearch: string;
}

export function CasesManager({ data, initialSearch }: CasesManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PastCaseRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PastCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states
  const [caseTitle, setCaseTitle] = useState("");
  const [caseNumber, setCaseNumber] = useState("");
  const [year, setYear] = useState("");
  const [courtName, setCourtName] = useState("");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [outcome, setOutcome] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
  const [removePdf, setRemovePdf] = useState(false);

  function openCreate() {
    setEditing(null);
    setCaseTitle("");
    setCaseNumber("");
    setYear(String(new Date().getFullYear()));
    setCourtName("Lahore High Court");
    setCategory(PRACTICE_AREA_NAMES[0] ?? "");
    setSummary("");
    setOutcome("");
    setIsPublished(true);
    setSelectedPdf(null);
    setRemovePdf(false);
    setModalOpen(true);
  }

  function openEdit(item: PastCaseRow) {
    setEditing(item);
    setCaseTitle(item.case_title);
    setCaseNumber(item.case_number ?? "");
    setYear(item.year ?? "");
    setCourtName(item.court_name ?? "");
    setCategory(item.category ?? "");
    setSummary(item.summary ?? "");
    setOutcome(item.outcome ?? "");
    setIsPublished(item.is_published);
    setSelectedPdf(null);
    setRemovePdf(false);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const formData = new FormData();
    if (editing) formData.set("id", editing.id);
    formData.set("caseTitle", caseTitle);
    formData.set("caseNumber", caseNumber);
    formData.set("year", year);
    formData.set("courtName", courtName);
    formData.set("category", category);
    formData.set("summary", summary);
    formData.set("outcome", outcome);
    formData.set("isPublished", String(isPublished));
    formData.set("removePdf", String(removePdf));
    if (selectedPdf) {
      formData.set("pdfFile", selectedPdf);
    }

    const res = await savePastCaseAction(formData);
    setSaving(false);

    if (!res.success) {
      toast.error(res.error || "Could not save case record.");
      return;
    }

    toast.success(editing ? "Case updated successfully." : "New case added.");
    setModalOpen(false);
    router.refresh();
  }

  async function handleTogglePublish(item: PastCaseRow) {
    const res = await togglePastCasePublishAction(item.id, !item.is_published);
    if (!res.success) {
      toast.error(res.error || "Could not change publication state.");
      return;
    }
    toast.success(item.is_published ? "Case moved to draft." : "Case published.");
    router.refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deletePastCaseAction(deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error || "Failed to delete case.");
      return;
    }
    toast.success("Case deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    startTransition(() => {
      router.push(qs.toString() ? `/admin/cases?${qs.toString()}` : "/admin/cases");
    });
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    return qs.toString() ? `/admin/cases?${qs.toString()}` : "/admin/cases";
  }

  const columns: DataTableColumn<PastCaseRow>[] = [
    {
      key: "title",
      header: "Case Title & Number",
      render: (row) => (
        <div>
          <p className="font-semibold text-midnight">{row.case_title}</p>
          <p className="mt-0.5 font-data text-xs text-mutedslate">
            {[row.case_number, row.year].filter(Boolean).join(" • ") || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "court",
      header: "Court & Category",
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-midnight">{row.court_name || "—"}</p>
          <p className="text-xs text-mutedslate">{row.category || "—"}</p>
        </div>
      ),
    },
    {
      key: "pdf",
      header: "Judgment PDF",
      render: (row) =>
        row.pdf_url ? (
          <a
            href={row.pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-midnight underline decoration-champagne underline-offset-4 hover:text-champagne"
          >
            <FileText className="h-3.5 w-3.5 text-champagne" />
            Preview PDF
          </a>
        ) : (
          <span className="text-xs text-mutedslate">No PDF</span>
        ),
    },
    {
      key: "status",
      header: "Visibility",
      render: (row) => (
        <button
          type="button"
          onClick={() => handleTogglePublish(row)}
          className={cn(
            "inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors",
            row.is_published
              ? "border-emerald-700/25 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
              : "border-midnight/15 bg-ivory text-mutedslate hover:border-midnight/30"
          )}
        >
          {row.is_published ? (
            <>
              <Eye className="h-3 w-3" /> Published
            </>
          ) : (
            <>
              <EyeOff className="h-3 w-3" /> Draft
            </>
          )}
        </button>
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
            onClick={() => openEdit(row)}
            className="inline-flex items-center gap-1 rounded-sm border border-midnight/15 bg-ivory px-2.5 py-1.5 text-xs font-medium text-midnight hover:border-champagne hover:text-champagne"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.case_title}`}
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
      <div className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, number, court..."
              className="form-input py-2 pl-9 text-xs sm:w-72"
            />
          </div>
          <button type="submit" disabled={isPending} className="btn-outline-navy px-4 py-2 text-[11px]">
            Filter
          </button>
        </form>

        <button type="button" onClick={openCreate} className="btn-navy px-5 py-2.5">
          <Plus className="h-4 w-4 text-champagne" />
          Add Published Case
        </button>
      </div>

      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title="No Past Cases Added Yet"
            description="Create verified case briefs and attach official PDF judgments for the public case archive."
            action={
              <button type="button" onClick={openCreate} className="btn-navy">
                <Plus className="h-4 w-4 text-champagne" />
                Add First Case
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

      {/* Add / Edit Case Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit Case Record" : "Add Case Record"}
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <h2 className="font-serif text-xl font-medium">
                {editing ? "Edit Published Case" : "Add New Published Case"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label htmlFor="case-title" className="form-label">
                  Case Title <span className="text-red-800">*</span>
                </label>
                <input
                  id="case-title"
                  required
                  value={caseTitle}
                  onChange={(e) => setCaseTitle(e.target.value)}
                  placeholder="e.g., ABC Corporation vs. Federal Board of Revenue"
                  className="form-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="case-number" className="form-label">
                    Case Number
                  </label>
                  <input
                    id="case-number"
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder="e.g., W.P. No. 12345"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="case-year" className="form-label">
                    Year
                  </label>
                  <input
                    id="case-year"
                    maxLength={4}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2025"
                    className="form-input font-data"
                  />
                </div>
                <div>
                  <label htmlFor="case-publish" className="form-label">
                    Publication Status
                  </label>
                  <select
                    id="case-publish"
                    value={isPublished ? "published" : "draft"}
                    onChange={(e) => setIsPublished(e.target.value === "published")}
                    className="form-input"
                  >
                    <option value="published">Published (Public)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="case-court-name" className="form-label">
                    Court / Tribunal
                  </label>
                  <input
                    id="case-court-name"
                    list="court-suggestions"
                    value={courtName}
                    onChange={(e) => setCourtName(e.target.value)}
                    placeholder="Lahore High Court"
                    className="form-input"
                  />
                  <datalist id="court-suggestions">
                    {COURT_NAME_LIST.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="case-category-name" className="form-label">
                    Practice Category
                  </label>
                  <select
                    id="case-category-name"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="form-input"
                  >
                    <option value="">Select category</option>
                    {PRACTICE_AREA_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="case-summary" className="form-label">
                  Legal Summary
                </label>
                <textarea
                  id="case-summary"
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise factual background, key statutory issues, and judicial reasoning..."
                  className="form-input"
                />
              </div>

              <div>
                <label htmlFor="case-outcome" className="form-label">
                  Recorded Outcome / Disposition
                </label>
                <input
                  id="case-outcome"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="e.g., Petition allowed; impugned notice set aside."
                  className="form-input"
                />
              </div>

              <FileUploader
                existingFileUrl={editing?.pdf_url}
                selectedFile={selectedPdf}
                removeExisting={removePdf}
                onFileSelect={setSelectedPdf}
                onToggleRemoveExisting={setRemovePdf}
              />

              <div className="flex items-center justify-end gap-3 border-t border-midnight/10 pt-5">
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
                  {saving ? "Saving Case..." : editing ? "Save Changes" : "Publish Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Case Record"
        description={`Delete "${deleteTarget?.case_title}" and any attached Judgment PDF from storage? This action cannot be undone.`}
        confirmLabel="Delete Case"
        isLoading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
