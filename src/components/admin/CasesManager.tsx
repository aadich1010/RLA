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
  Scale,
  MapPin,
  CalendarClock,
} from "lucide-react";
import type { CaseForOption, PaginatedResult, PastCaseRow } from "@/types";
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
import { CASE_FOR_OPTIONS, COURT_NAME_LIST } from "@/config/courts";
import { formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

interface CasesManagerProps {
  data: PaginatedResult<PastCaseRow>;
  initialSearch: string;
  nextSerialNumber: number;
}

function splitCaseTitleParties(
  title: string,
  petitioner?: string | null,
  respondent?: string | null
): { petitioner: string; respondent: string } {
  if (petitioner || respondent) {
    return {
      petitioner: petitioner ?? "",
      respondent: respondent ?? "",
    };
  }

  const parts = title.split(/\s+(?:v\/s\.?|vs\.?|versus)\s+/i);
  if (parts.length >= 2) {
    return {
      petitioner: parts[0]?.trim() ?? "",
      respondent: parts.slice(1).join(" V/s ").trim(),
    };
  }

  return { petitioner: title.trim(), respondent: "" };
}

export function CasesManager({
  data,
  initialSearch,
  nextSerialNumber,
}: CasesManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialSearch);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PastCaseRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PastCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states (in form sequence)
  const [caseNumber, setCaseNumber] = useState("");
  const [petitionerName, setPetitionerName] = useState("");
  const [respondentName, setRespondentName] = useState("");
  const [courtName, setCourtName] = useState("");
  const [caseFor, setCaseFor] = useState<CaseForOption | "">("");
  const [previousHearingDate, setPreviousHearingDate] = useState("");
  const [currentHearingDate, setCurrentHearingDate] = useState("");
  const [nextHearingDate, setNextHearingDate] = useState("");
  const [location, setLocation] = useState("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [outcome, setOutcome] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
  const [removePdf, setRemovePdf] = useState(false);

  function openCreate() {
    setEditing(null);
    setCaseNumber("");
    setPetitionerName("");
    setRespondentName("");
    setCourtName("");
    setCaseFor("");
    setPreviousHearingDate("");
    setCurrentHearingDate("");
    setNextHearingDate("");
    setLocation("");
    setYear(String(new Date().getFullYear()));
    setCategory(PRACTICE_AREA_NAMES[0] ?? "");
    setSummary("");
    setOutcome("");
    setIsPublished(true);
    setSelectedPdf(null);
    setRemovePdf(false);
    setModalOpen(true);
  }

  function openEdit(item: PastCaseRow) {
    const parties = splitCaseTitleParties(
      item.case_title,
      item.petitioner_name,
      item.respondent_name
    );
    const validCourt =
      item.court_name &&
      (COURT_NAME_LIST as readonly string[]).includes(item.court_name)
        ? item.court_name
        : "";

    setEditing(item);
    setCaseNumber(item.case_number ?? "");
    setPetitionerName(parties.petitioner);
    setRespondentName(parties.respondent);
    setCourtName(validCourt);
    setCaseFor(item.case_for ?? "");
    setPreviousHearingDate(item.previous_hearing_date ?? "");
    setCurrentHearingDate(item.current_hearing_date ?? "");
    setNextHearingDate(item.next_hearing_date ?? "");
    setLocation(item.location ?? "");
    setYear(item.year ?? String(new Date().getFullYear()));
    setCategory(item.category ?? PRACTICE_AREA_NAMES[0] ?? "");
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
    formData.set("caseNumber", caseNumber);
    formData.set("petitionerName", petitionerName);
    formData.set("respondentName", respondentName);
    formData.set("courtName", courtName);
    formData.set("caseFor", caseFor);
    formData.set("previousHearingDate", previousHearingDate);
    formData.set("currentHearingDate", currentHearingDate);
    formData.set("nextHearingDate", nextHearingDate);
    formData.set("location", location);
    formData.set("year", year);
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

    toast.success(
      editing
        ? `Case Sr. #${res.data?.serial_number ?? editing.serial_number} updated successfully.`
        : `New case added (Sr. #${res.data?.serial_number ?? nextSerialNumber}).`
    );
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
      key: "serial",
      header: "Sr. #",
      className: "whitespace-nowrap font-data text-xs font-semibold text-midnight",
      render: (row) => `#${row.serial_number}`,
    },
    {
      key: "title",
      header: "Case Title & Number",
      render: (row) => (
        <div>
          <p className="font-semibold text-midnight">{row.case_title}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 font-data text-xs text-mutedslate">
            <span>{[row.case_number, row.year].filter(Boolean).join(" • ") || "—"}</span>
            {row.case_for && (
              <span className="inline-flex items-center rounded-sm border border-champagne/40 bg-ivory px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-midnight">
                For: {row.case_for}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "court",
      header: "Court & Location",
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-midnight">{row.court_name || "—"}</p>
          {row.location && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-mutedslate">
              <MapPin className="h-3 w-3 shrink-0 text-champagne" />
              <span>{row.location}</span>
            </p>
          )}
          <p className="text-xs text-mutedslate">{row.category || "—"}</p>
        </div>
      ),
    },
    {
      key: "hearings",
      header: "Hearing Dates",
      className: "whitespace-nowrap",
      render: (row) => (
        <div className="space-y-0.5 font-data text-[11px]">
          {row.next_hearing_date ? (
            <p className="flex items-center gap-1 font-semibold text-midnight">
              <CalendarClock className="h-3 w-3 shrink-0 text-champagne" />
              Next: {formatShortDate(row.next_hearing_date)}
            </p>
          ) : (
            <p className="text-mutedslate">Next: —</p>
          )}
          {row.current_hearing_date && (
            <p className="text-mutedslate">
              Curr: {formatShortDate(row.current_hearing_date)}
            </p>
          )}
          {row.previous_hearing_date && (
            <p className="text-mutedslate/80">
              Prev: {formatShortDate(row.previous_hearing_date)}
            </p>
          )}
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

  const displayedSerialNumber = editing
    ? String(editing.serial_number)
    : String(nextSerialNumber);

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
              placeholder="Search title, number, court, for, location..."
              className="form-input py-2 pl-9 text-xs sm:w-80"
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
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            {/* Modal Header with Home Page Scales of Justice Icon */}
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="font-serif text-xl font-medium">
                  {editing ? "Edit Published Case" : "Add New Published Case"}
                </h2>
              </div>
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
              {/* Auto Serial Number + 1. Case Number */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="case-serial-number" className="form-label">
                    Serial Number (Auto) <span className="text-red-800">*</span>
                  </label>
                  <input
                    id="case-serial-number"
                    type="text"
                    readOnly
                    required
                    tabIndex={-1}
                    value={displayedSerialNumber}
                    aria-readonly="true"
                    className="form-input cursor-default bg-ivory/80 font-data font-semibold text-midnight"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="case-number" className="form-label">
                    Case Number <span className="text-red-800">*</span>
                  </label>
                  <input
                    id="case-number"
                    required
                    maxLength={120}
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder="e.g., W.P. No. 12345"
                    className="form-input font-data"
                  />
                </div>
              </div>

              {/* 2. Case Title (Two Input Boxes with V/s in the Center) */}
              <div>
                <label htmlFor="case-petitioner" className="form-label">
                  Case Title <span className="text-red-800">*</span>
                </label>
                <div className="grid items-center gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
                  <input
                    id="case-petitioner"
                    required
                    maxLength={140}
                    value={petitionerName}
                    onChange={(e) => setPetitionerName(e.target.value)}
                    placeholder="Petitioner / Appellant / Plaintiff"
                    aria-label="Petitioner / Appellant / Plaintiff"
                    className="form-input"
                  />
                  <div className="flex items-center justify-center">
                    <span className="inline-flex items-center justify-center rounded-sm border border-champagne/50 bg-ivory px-3 py-1.5 font-serif text-sm font-semibold tracking-wide text-midnight">
                      V/s
                    </span>
                  </div>
                  <input
                    id="case-respondent"
                    required
                    maxLength={140}
                    value={respondentName}
                    onChange={(e) => setRespondentName(e.target.value)}
                    placeholder="Respondent / Defendant"
                    aria-label="Respondent / Defendant"
                    className="form-input"
                  />
                </div>
              </div>

              {/* 3. Court / Tribunal (Non-editable Dropdown) + 4. FOR Dropdown */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="case-court-name" className="form-label">
                    Court / Tribunal <span className="text-red-800">*</span>
                  </label>
                  <select
                    id="case-court-name"
                    required
                    value={courtName}
                    onChange={(e) => setCourtName(e.target.value)}
                    className="form-input"
                  >
                    <option value="" disabled>
                      Select Court / Tribunal
                    </option>
                    {COURT_NAME_LIST.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="case-for" className="form-label">
                    For <span className="text-red-800">*</span>
                  </label>
                  <select
                    id="case-for"
                    required
                    value={caseFor}
                    onChange={(e) => setCaseFor(e.target.value as CaseForOption | "")}
                    className="form-input"
                  >
                    <option value="" disabled>
                      Select Purpose
                    </option>
                    {CASE_FOR_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 5. Previous Hearing Date (Optional) | 6. Current Date of Hearing (*) | 7. Next Date of Hearing (*) */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="case-prev-hearing" className="form-label">
                    Previous Hearing Date
                  </label>
                  <input
                    id="case-prev-hearing"
                    type="date"
                    value={previousHearingDate}
                    onChange={(e) => setPreviousHearingDate(e.target.value)}
                    className="form-input font-data"
                  />
                </div>

                <div>
                  <label htmlFor="case-current-hearing" className="form-label">
                    Current Date of Hearing <span className="text-red-800">*</span>
                  </label>
                  <input
                    id="case-current-hearing"
                    type="date"
                    required
                    value={currentHearingDate}
                    onChange={(e) => setCurrentHearingDate(e.target.value)}
                    className="form-input font-data"
                  />
                </div>

                <div>
                  <label htmlFor="case-next-hearing" className="form-label">
                    Next Date of Hearing <span className="text-red-800">*</span>
                  </label>
                  <input
                    id="case-next-hearing"
                    type="date"
                    required
                    value={nextHearingDate}
                    onChange={(e) => setNextHearingDate(e.target.value)}
                    className="form-input font-data"
                  />
                </div>
              </div>

              {/* Location (Optional) + Practice Category (*) */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="case-location" className="form-label">
                    Location
                  </label>
                  <input
                    id="case-location"
                    maxLength={200}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Court Room No. 4, Lahore"
                    className="form-input"
                  />
                </div>

                <div>
                  <label htmlFor="case-category-name" className="form-label">
                    Practice Category <span className="text-red-800">*</span>
                  </label>
                  <select
                    id="case-category-name"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="form-input"
                  >
                    <option value="" disabled>
                      Select category
                    </option>
                    {PRACTICE_AREA_NAMES.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Existing Fields Preserved: Year (*) + Publication Status (*) */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="case-year" className="form-label">
                    Year <span className="text-red-800">*</span>
                  </label>
                  <input
                    id="case-year"
                    required
                    maxLength={4}
                    pattern="\d{4}"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2026"
                    className="form-input font-data"
                  />
                </div>

                <div>
                  <label htmlFor="case-publish" className="form-label">
                    Publication Status <span className="text-red-800">*</span>
                  </label>
                  <select
                    id="case-publish"
                    required
                    value={isPublished ? "published" : "draft"}
                    onChange={(e) => setIsPublished(e.target.value === "published")}
                    className="form-input"
                  >
                    <option value="published">Published (Public)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>
              </div>

              {/* Existing Field Preserved: Legal Summary (*) */}
              <div>
                <label htmlFor="case-summary" className="form-label">
                  Legal Summary <span className="text-red-800">*</span>
                </label>
                <textarea
                  id="case-summary"
                  required
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise factual background, key statutory issues, and judicial reasoning..."
                  className="form-input"
                />
              </div>

              {/* Existing Field Preserved: Recorded Outcome / Disposition (*) */}
              <div>
                <label htmlFor="case-outcome" className="form-label">
                  Recorded Outcome / Disposition <span className="text-red-800">*</span>
                </label>
                <input
                  id="case-outcome"
                  required
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="e.g., Petition allowed; impugned notice set aside."
                  className="form-input"
                />
              </div>

              {/* Existing Field Preserved: Judgment PDF Document */}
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
