import { useEffect, useRef, useState, useTransition } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  FileText,
  X,
  Eye,
  EyeOff,
  Scale,
  MapPin,
  CalendarClock,
  Calendar,
  Printer,
  Search,
  Landmark,
  FileDown,
  ChevronDown,
  Check,
  Phone,
  UserCheck,
} from "lucide-react";
import type { CaseForOption, PaginatedResult, RlaCaseRow } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { FileUploader } from "@/components/ui/FileUploader";
import { CaseTitleText } from "@/components/ui/CaseTitleText";
import { RowActionMatrix } from "@/components/admin/RowActionMatrix";
import { ProtectedDeleteDialog } from "@/components/admin/ProtectedDeleteDialog";
import {
  deleteRlaCaseApi,
  saveRlaCaseApi,
  toggleRlaCasePublishApi,
} from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { PRACTICE_AREA_NAMES } from "@/config/practice-areas";
import { CASE_FOR_OPTIONS, COURT_NAME_LIST } from "@/config/courts";
import { formatShortDate } from "@/lib/utils/format";
import { escapeHtml, openPrintDocument } from "@/lib/utils/print";
import {
  formatCaseTitleHtml,
  formatReferredBy,
  normalizePreviousHearingDates,
  splitCaseTitleParties,
} from "@/lib/utils/rla-case";
import { cn } from "@/lib/utils/cn";

interface RlaCasesManagerProps {
  data: PaginatedResult<RlaCaseRow>;
  nextSerialNumber: number;
  initialSearch: string;
  initialDate: string;
  initialCourt: string;
}

function getRowDisplayTitle(row: RlaCaseRow): string {
  return (
    row.case_title ||
    row.petitioner_vs_respondent ||
    (row.case_number ? `Case ${row.case_number}` : `Case ${row.serial_number}`)
  );
}

export function RlaCasesManager({
  data,
  nextSerialNumber,
  initialSearch,
  initialDate,
  initialCourt,
}: RlaCasesManagerProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { bumpDataRevision } = useAdminAuth();
  const [, startTransition] = useTransition();
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const courtDropdownRef = useRef<HTMLDivElement | null>(null);
  const prevDateInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pendingFocusPrevDateIdxRef = useRef<number | null>(null);

  const [search, setSearch] = useState(initialSearch);
  const [dateFilter, setDateFilter] = useState(initialDate);
  const [courtFilter, setCourtFilter] = useState(initialCourt);
  const [courtDropdownOpen, setCourtDropdownOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RlaCaseRow | null>(null);
  const [previewTarget, setPreviewTarget] = useState<RlaCaseRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RlaCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states
  const [caseNumber, setCaseNumber] = useState("");
  const [petitionerName, setPetitionerName] = useState("");
  const [respondentName, setRespondentName] = useState("");
  const [petitionerBold, setPetitionerBold] = useState(false);
  const [respondentBold, setRespondentBold] = useState(false);
  const [referredByName, setReferredByName] = useState("");
  const [referredByPhone, setReferredByPhone] = useState("");
  const [courtName, setCourtName] = useState("");
  const [location, setLocation] = useState("");
  const [previousHearingDates, setPreviousHearingDates] = useState<string[]>([""]);
  const [currentHearingDate, setCurrentHearingDate] = useState("");
  const [nextHearingDate, setNextHearingDate] = useState("");
  const [caseFor, setCaseFor] = useState<CaseForOption | "">("");
  const [category, setCategory] = useState("");
  const [year, setYear] = useState("");
  const [summary, setSummary] = useState("");
  const [outcome, setOutcome] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
  const [removePdf, setRemovePdf] = useState(false);

  useEffect(() => {
    const idx = pendingFocusPrevDateIdxRef.current;
    if (idx !== null) {
      pendingFocusPrevDateIdxRef.current = null;
      prevDateInputRefs.current[idx]?.focus();
    }
  }, [previousHearingDates.length]);

  function addPreviousHearingDateField() {
    setPreviousHearingDates((prev) => {
      if (prev.length >= 200) return prev;
      pendingFocusPrevDateIdxRef.current = prev.length;
      return [...prev, ""];
    });
  }

  function updatePreviousHearingDateField(index: number, value: string) {
    setPreviousHearingDates((prev) =>
      prev.map((item, i) => (i === index ? value : item))
    );
  }

  function removePreviousHearingDateField(index: number) {
    setPreviousHearingDates((prev) => {
      if (prev.length <= 1) return [""];
      return prev.filter((_, i) => i !== index);
    });
  }

  function applyFilters(nextSearch: string, nextDate: string, nextCourt: string) {
    const qs = new URLSearchParams();
    if (nextSearch.trim()) qs.set("search", nextSearch.trim());
    if (nextDate.trim()) qs.set("date", nextDate.trim());
    if (nextCourt.trim()) qs.set("court", nextCourt.trim());
    startTransition(() => {
      navigate(
        qs.toString() ? `/admin/rla-cases?${qs.toString()}` : "/admin/rla-cases"
      );
    });
  }

  // Close Select Court dropdown on outside click or Escape key
  useEffect(() => {
    if (!courtDropdownOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCourtDropdownOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        courtDropdownRef.current &&
        event.target instanceof Node &&
        !courtDropdownRef.current.contains(event.target)
      ) {
        setCourtDropdownOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [courtDropdownOpen]);

  // Live debounced filtering for Case No. / Case Title (since SEARCH button is removed)
  useEffect(() => {
    if (search.trim() === initialSearch.trim()) return;
    const timer = setTimeout(() => {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (dateFilter.trim()) qs.set("date", dateFilter.trim());
      if (courtFilter.trim()) qs.set("court", courtFilter.trim());
      startTransition(() => {
        navigate(
          qs.toString() ? `/admin/rla-cases?${qs.toString()}` : "/admin/rla-cases"
        );
      });
    }, 280);
    return () => clearTimeout(timer);
  }, [search, dateFilter, courtFilter, initialSearch, navigate]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilters(search, dateFilter, courtFilter);
  }

  function handleOpenDatePicker() {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") {
      input.showPicker();
    } else {
      input.focus();
      input.click();
    }
  }

  function printSingleCase(row: RlaCaseRow) {
    const displayTitle = getRowDisplayTitle(row);
    const titleHtml = formatCaseTitleHtml({
      caseTitle: row.case_title || row.petitioner_vs_respondent,
      petitionerName: row.petitioner_name,
      respondentName: row.respondent_name,
      petitionerBold: row.petitioner_bold,
      respondentBold: row.respondent_bold,
      fallback: displayTitle,
    });
    const prevDates = normalizePreviousHearingDates(
      row.previous_hearing_dates,
      row.previous_hearing_date
    );
    const prevDatesHtml =
      prevDates.length > 0
        ? prevDates.map((d) => escapeHtml(formatShortDate(d))).join("<br />")
        : "—";
    const referredByDisplay = formatReferredBy(
      row.referred_by_name,
      row.referred_by_phone
    );
    const displayYear = row.year || row.case_year || "—";
    const bodyHtml = `
      <h2>RLA Case Brief — Sr. No. 1</h2>
      <table>
        <tbody>
          <tr><td class="detail-label">Sr. No.</td><td>1</td></tr>
          <tr><td class="detail-label">Case Number</td><td>${escapeHtml(row.case_number)}</td></tr>
          <tr><td class="detail-label">Case Title</td><td>${titleHtml}</td></tr>
          <tr><td class="detail-label">Court / Tribunal</td><td>${escapeHtml(row.court_name)}</td></tr>
          <tr><td class="detail-label">Location</td><td>${escapeHtml(row.location)}</td></tr>
          <tr><td class="detail-label">Referred By</td><td>${escapeHtml(referredByDisplay)}</td></tr>
          <tr><td class="detail-label">Previous Dates of Hearing</td><td>${prevDatesHtml}</td></tr>
          <tr><td class="detail-label">Current Date of Hearing</td><td>${row.current_hearing_date ? escapeHtml(formatShortDate(row.current_hearing_date)) : "—"}</td></tr>
          <tr><td class="detail-label">Next Date of Hearing</td><td><strong>${row.next_hearing_date ? escapeHtml(formatShortDate(row.next_hearing_date)) : "—"}</strong></td></tr>
          <tr><td class="detail-label">For</td><td>${row.case_for ? `<span class="badge">${escapeHtml(row.case_for)}</span>` : "—"}</td></tr>
          <tr><td class="detail-label">Year</td><td>${escapeHtml(displayYear)}</td></tr>
          <tr><td class="detail-label">Visibility</td><td>${row.is_published ? "Published (Public)" : "Draft (Admin Only)"}</td></tr>
          <tr><td class="detail-label">Legal Summary</td><td style="white-space:pre-line;">${escapeHtml(row.summary)}</td></tr>
          <tr><td class="detail-label">Recorded Outcome / Disposition</td><td>${escapeHtml(row.outcome)}</td></tr>
        </tbody>
      </table>
    `;
    openPrintDocument(`RLA Case - ${displayTitle}`, bodyHtml, {
      landscape: false,
      docketLabel: "RLA Cases Docket",
    });
  }

  function printCaseList() {
    if (data.items.length === 0) {
      toast.info("No RLA cases available to print.");
      return;
    }

    const filterParts: string[] = [];
    if (initialSearch) filterParts.push(`Search: "${initialSearch}"`);
    if (initialDate) filterParts.push(`Date: ${formatShortDate(initialDate)}`);
    if (initialCourt) filterParts.push(`Court: ${initialCourt}`);
    const subtitle =
      filterParts.length > 0
        ? `Filtered List (${filterParts.join(" • ")}) — ${data.items.length} case(s)`
        : `Complete RLA Cases List — ${data.items.length} case(s)`;

    const rowsHtml = data.items
      .map((row, index) => {
        const printSerialNumber = index + 1;
        const displayTitle = getRowDisplayTitle(row);
        const titleHtml = formatCaseTitleHtml({
          caseTitle: row.case_title || row.petitioner_vs_respondent,
          petitionerName: row.petitioner_name,
          respondentName: row.respondent_name,
          petitionerBold: row.petitioner_bold,
          respondentBold: row.respondent_bold,
          fallback: displayTitle,
        });
        const displayYear = row.year || row.case_year;
        const prevDates = normalizePreviousHearingDates(
          row.previous_hearing_dates,
          row.previous_hearing_date
        );
        const hearings = [
          prevDates.length > 0
            ? `Prev: ${prevDates
                .map((d) => escapeHtml(formatShortDate(d)))
                .join(", ")}`
            : null,
          row.current_hearing_date
            ? `Curr: ${escapeHtml(formatShortDate(row.current_hearing_date))}`
            : null,
          row.next_hearing_date
            ? `<strong>Next: ${escapeHtml(formatShortDate(row.next_hearing_date))}</strong>`
            : null,
        ]
          .filter(Boolean)
          .join("<br />");

        return `<tr>
          <td style="width:56px;font-weight:600;white-space:nowrap;">${printSerialNumber}</td>
          <td>${escapeHtml([row.case_number, displayYear].filter(Boolean).join(" / "))}</td>
          <td>${titleHtml}</td>
          <td>${escapeHtml(row.court_name)}${row.location ? `<br /><span class="muted">${escapeHtml(row.location)}</span>` : ""}</td>
          <td style="white-space:nowrap;">${row.case_for ? `<span class="badge">${escapeHtml(row.case_for)}</span>` : "—"}</td>
          <td>${hearings || "—"}</td>
          <td>${escapeHtml(row.outcome)}</td>
        </tr>`;
      })
      .join("");

    const bodyHtml = `
      <h2>${escapeHtml(subtitle)}</h2>
      <table>
        <thead>
          <tr>
            <th>Sr. No.</th>
            <th>Case No.</th>
            <th>Case Title</th>
            <th>Court &amp; Location</th>
            <th>For</th>
            <th>Hearing Dates</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;

    openPrintDocument("Rehmat Law Associates - RLA Cases List", bodyHtml, {
      landscape: true,
      docketLabel: "RLA Cases Docket",
    });
  }

  function openCreate() {
    setEditing(null);
    setCaseNumber("");
    setPetitionerName("");
    setRespondentName("");
    setPetitionerBold(false);
    setRespondentBold(false);
    setReferredByName("");
    setReferredByPhone("");
    setCourtName("");
    setLocation("");
    setPreviousHearingDates([""]);
    setCurrentHearingDate("");
    setNextHearingDate("");
    setCaseFor("");
    setCategory(PRACTICE_AREA_NAMES[0] ?? "");
    setYear(String(new Date().getFullYear()));
    setSummary("");
    setOutcome("");
    setIsPublished(true);
    setSelectedPdf(null);
    setRemovePdf(false);
    setModalOpen(true);
  }

  function openEdit(item: RlaCaseRow) {
    const parties = splitCaseTitleParties(
      item.case_title || item.petitioner_vs_respondent,
      item.petitioner_name,
      item.respondent_name
    );
    const validCourt =
      item.court_name &&
      (COURT_NAME_LIST as readonly string[]).includes(item.court_name)
        ? item.court_name
        : "";
    const existingPrevDates = normalizePreviousHearingDates(
      item.previous_hearing_dates,
      item.previous_hearing_date
    );

    setEditing(item);
    setCaseNumber(item.case_number ?? "");
    setPetitionerName(parties.petitioner);
    setRespondentName(parties.respondent);
    setPetitionerBold(Boolean(item.petitioner_bold));
    setRespondentBold(Boolean(item.respondent_bold));
    setReferredByName(item.referred_by_name ?? "");
    setReferredByPhone(item.referred_by_phone ?? "");
    setCourtName(validCourt);
    setLocation(item.location ?? "");
    setPreviousHearingDates(existingPrevDates.length > 0 ? existingPrevDates : [""]);
    setCurrentHearingDate(item.current_hearing_date ?? "");
    setNextHearingDate(item.next_hearing_date ?? "");
    setCaseFor(item.case_for ?? "");
    setCategory(item.category ?? "");
    setYear(item.year ?? item.case_year ?? "");
    setSummary(item.summary ?? "");
    setOutcome(item.outcome ?? "");
    setIsPublished(item.is_published);
    setSelectedPdf(null);
    setRemovePdf(false);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const formData = new FormData();
      if (editing) formData.set("id", editing.id);
      formData.set("caseNumber", caseNumber);
      formData.set("petitionerName", petitionerName);
      formData.set("respondentName", respondentName);
      formData.set("petitionerBold", String(petitionerBold));
      formData.set("respondentBold", String(respondentBold));
      formData.set("referredByName", referredByName);
      formData.set("referredByPhone", referredByPhone);
      formData.set("courtName", courtName);
      formData.set("location", location);
      for (const dateVal of previousHearingDates) {
        const trimmed = dateVal.trim();
        if (trimmed) {
          formData.append("previousHearingDates[]", trimmed);
        }
      }
      formData.set("currentHearingDate", currentHearingDate);
      formData.set("nextHearingDate", nextHearingDate);
      formData.set("caseFor", caseFor);
      formData.set("category", category);
      formData.set("year", year);
      formData.set("summary", summary);
      formData.set("outcome", outcome);
      formData.set("isPublished", String(isPublished));
      formData.set("removePdf", String(removePdf));
      if (selectedPdf) {
        formData.set("pdfFile", selectedPdf);
      }

      const res = await saveRlaCaseApi(formData);

      if (!res.success) {
        toast.error(res.error || "Could not save RLA case record.");
        return;
      }

      toast.success(
        editing
          ? `RLA Case Sr. No. ${res.data?.serial_number ?? editing.serial_number} updated successfully.`
          : `New RLA case added (Sr. No. ${res.data?.serial_number ?? nextSerialNumber}).`
      );
      setModalOpen(false);
      bumpDataRevision();
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: RlaCaseRow) {
    const res = await toggleRlaCasePublishApi(item.id, !item.is_published);
    if (!res.success) {
      toast.error(res.error || "Could not change visibility state.");
      return;
    }
    toast.success(
      item.is_published ? "RLA case moved to draft." : "RLA case marked published."
    );
    bumpDataRevision();
  }

  async function handleDelete(verifiedPassword: string) {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await deleteRlaCaseApi(deleteTarget.id, verifiedPassword);

      if (!res.success) {
        toast.error(res.error || "Failed to delete RLA case.");
        return;
      }
      toast.success("RLA case moved to Deleted Cases folder.");
      setDeleteTarget(null);
      if (previewTarget?.id === deleteTarget.id) setPreviewTarget(null);
      bumpDataRevision();
    } finally {
      setDeleting(false);
    }
  }

  function buildPageHref(page: number) {
    const qs = new URLSearchParams(searchParams.toString());
    if (page > 1) qs.set("page", String(page));
    else qs.delete("page");
    return qs.toString() ? `/admin/rla-cases?${qs.toString()}` : "/admin/rla-cases";
  }

  const columns: DataTableColumn<RlaCaseRow>[] = [
    {
      key: "serial",
      header: "Sr. No.",
      className: "w-14 px-3 whitespace-nowrap",
      render: (row) => (
        <span className="font-data text-xs font-medium text-midnight">
          {row.serial_number}
        </span>
      ),
    },
    {
      key: "title",
      header: "Case Title & Number",
      className: "px-3.5",
      render: (row) => {
        const displayTitle = getRowDisplayTitle(row);
        const displayYear = row.year || row.case_year;
        const referredByDisplay = formatReferredBy(
          row.referred_by_name,
          row.referred_by_phone
        );

        return (
          <div>
            <p className="text-midnight">
              <CaseTitleText
                caseTitle={row.case_title || row.petitioner_vs_respondent}
                petitionerName={row.petitioner_name}
                respondentName={row.respondent_name}
                petitionerBold={row.petitioner_bold}
                respondentBold={row.respondent_bold}
                fallback={displayTitle}
              />
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-data text-xs text-mutedslate">
              <span>
                {[row.case_number, displayYear].filter(Boolean).join(" • ") || "—"}
              </span>
              {row.case_for && (
                <span className="inline-flex items-center rounded-sm border border-champagne/40 bg-ivory px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-midnight">
                  For: {row.case_for}
                </span>
              )}
            </div>
            {referredByDisplay && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-mutedslate">
                <UserCheck className="h-3 w-3 shrink-0 text-champagne" />
                <span>
                  Ref:{" "}
                  <span className="font-medium text-midnight">
                    {row.referred_by_name || "—"}
                  </span>
                  {row.referred_by_phone ? (
                    <span className="font-data text-mutedslate">
                      {" "}
                      • {row.referred_by_phone}
                    </span>
                  ) : null}
                </span>
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "court",
      header: "Court & Location",
      className: "px-3.5",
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
      className: "px-3.5 whitespace-nowrap",
      render: (row) => {
        const prevDates = normalizePreviousHearingDates(
          row.previous_hearing_dates,
          row.previous_hearing_date
        );
        const visiblePrevDates = prevDates.slice(0, 3);
        const extraPrevCount = prevDates.length - visiblePrevDates.length;

        return (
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
            {prevDates.length > 0 && (
              <div
                title={prevDates.map((d) => formatShortDate(d)).join(", ")}
                className="space-y-0.5 text-mutedslate/85"
              >
                {visiblePrevDates.map((d, idx) => (
                  <p key={`${d}-${idx}`}>
                    {idx === 0 ? "Prev: " : "      "}
                    {formatShortDate(d)}
                  </p>
                ))}
                {extraPrevCount > 0 && (
                  <p className="text-[10px] font-medium text-champagne">
                    +{extraPrevCount} more previous{" "}
                    {extraPrevCount === 1 ? "date" : "dates"}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "pdf",
      header: "Attach File (PDF)",
      className: "px-3.5 whitespace-nowrap",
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
      className: "px-3.5 whitespace-nowrap",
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
      className: "px-3.5 text-right whitespace-nowrap",
      render: (row) => (
        <RowActionMatrix
          itemLabel={`RLA case ${getRowDisplayTitle(row)}`}
          onPreview={() => setPreviewTarget(row)}
          onEdit={() => openEdit(row)}
          onPrint={() => printSingleCase(row)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];

  const displayedSerialNumber = editing
    ? String(editing.serial_number)
    : String(nextSerialNumber);

  const hasActiveFilter = Boolean(initialSearch || initialDate || initialCourt);

  return (
    <div className="space-y-6">
      {/* Docket Header, Filter (Case No. / Title + Date Button + Search), Print List & Add New RLA Case */}
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Filter by Case No. or Case Title + Select Date Button + Search Button */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by Case No. or Case Title..."
                aria-label="Filter by Case Number or Case Title"
                className="form-input py-2 pl-9 text-xs sm:w-64"
              />
            </div>

            {/* Date Select Button + Clear X (Image 2 kept; SEARCH & Reset buttons removed) */}
            <div className="relative inline-flex items-center">
              <button
                type="button"
                onClick={handleOpenDatePicker}
                title="Select hearing date to filter"
                className={cn(
                  "inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-all duration-200",
                  dateFilter
                    ? "border-champagne bg-champagne/15 text-midnight"
                    : "border-midnight/20 bg-white text-midnight hover:border-champagne hover:bg-ivory"
                )}
              >
                <Calendar className="h-3.5 w-3.5 text-champagne" />
                <span>
                  {dateFilter ? formatShortDate(dateFilter) : "Select Date"}
                </span>
              </button>
              <input
                ref={dateInputRef}
                type="date"
                aria-label="Select hearing date"
                value={dateFilter}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  setDateFilter(nextDate);
                  applyFilters(search, nextDate, courtFilter);
                }}
                tabIndex={-1}
                className="pointer-events-none absolute left-0 top-full h-0 w-full opacity-0"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter("");
                    applyFilters(search, "", courtFilter);
                  }}
                  aria-label="Clear selected date"
                  title="Clear date"
                  className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-mutedslate hover:border-champagne hover:text-midnight"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Select Court Dropdown Button (Filters local RLA Cases only — no online fetch) */}
            <div ref={courtDropdownRef} className="relative inline-flex items-center">
              <button
                type="button"
                onClick={() => setCourtDropdownOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={courtDropdownOpen}
                title="Select court to filter RLA cases"
                className={cn(
                  "inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-all duration-200",
                  courtFilter
                    ? "border-champagne bg-champagne/15 text-midnight"
                    : "border-midnight/20 bg-white text-midnight hover:border-champagne hover:bg-ivory"
                )}
              >
                <Landmark className="h-3.5 w-3.5 shrink-0 text-champagne" />
                <span className="max-w-[180px] truncate">
                  {courtFilter || "Select Court"}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-mutedslate transition-transform duration-200",
                    courtDropdownOpen && "rotate-180"
                  )}
                />
              </button>
              {courtFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setCourtFilter("");
                    setCourtDropdownOpen(false);
                    applyFilters(search, dateFilter, "");
                  }}
                  aria-label="Clear selected court"
                  title="Clear court"
                  className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-sm border border-midnight/15 bg-ivory text-mutedslate hover:border-champagne hover:text-midnight"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {courtDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Filter RLA cases by court"
                  className="absolute left-0 top-full z-40 mt-1.5 max-h-72 w-72 overflow-y-auto rounded-sm border border-champagne/40 bg-white py-1 shadow-editorial-lg"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={!courtFilter}
                    onClick={() => {
                      setCourtFilter("");
                      setCourtDropdownOpen(false);
                      applyFilters(search, dateFilter, "");
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium transition-colors hover:!shadow-none",
                      !courtFilter
                        ? "bg-champagne/15 font-semibold text-midnight"
                        : "text-midnight/85 hover:bg-ivory hover:text-midnight"
                    )}
                  >
                    <span>All Courts</span>
                    {!courtFilter && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-champagne" />
                    )}
                  </button>
                  <div className="my-1 border-t border-midnight/10" />
                  {COURT_NAME_LIST.map((court) => {
                    const isSelected = courtFilter === court;
                    return (
                      <button
                        key={court}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setCourtFilter(court);
                          setCourtDropdownOpen(false);
                          applyFilters(search, dateFilter, court);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition-colors hover:!shadow-none",
                          isSelected
                            ? "bg-champagne/15 font-semibold text-midnight"
                            : "text-midnight/85 hover:bg-ivory hover:text-midnight"
                        )}
                      >
                        <span className="truncate">{court}</span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-champagne" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </form>

          {/* Right Actions: Print List & Add New RLA Case */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={printCaseList}
              className="btn-outline-navy px-4 py-2 text-[11px]"
            >
              <Printer className="h-3.5 w-3.5 text-champagne" />
              Print List
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="btn-navy px-5 py-2.5"
            >
              <Plus className="h-4 w-4 text-champagne" />
              Add New RLA Case
            </button>
          </div>
        </div>

        <p className="text-xs text-mutedslate">
          <strong className="text-midnight">Rehmat Law Associates Docket:</strong>{" "}
          Showing{" "}
          <span className="font-data font-semibold text-midnight">
            {data.total}
          </span>{" "}
          {data.total === 1 ? "added RLA case" : "added RLA cases"}
          {hasActiveFilter && (
            <span className="ml-2 font-medium text-midnight/80">
              (Filtered
              {initialSearch ? ` • "${initialSearch}"` : ""}
              {initialDate ? ` • ${formatShortDate(initialDate)}` : ""}
              {initialCourt ? ` • ${initialCourt}` : ""})
            </span>
          )}
        </p>
      </div>

      {/* Added RLA Cases List */}
      <DataTable
        columns={columns}
        data={data.items}
        rowKey={(row) => row.id}
        emptyState={
          <EmptyState
            title={
              hasActiveFilter
                ? "No Matching RLA Cases Found"
                : "No RLA Cases Added Yet"
            }
            description={
              hasActiveFilter
                ? "Try clearing your case number, title, hearing date, or court filter to view all added RLA cases."
                : "Add cases handled by Rehmat Law Associates here. All RLA cases you add will appear in this list."
            }
            action={
              hasActiveFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setDateFilter("");
                    setCourtFilter("");
                    setCourtDropdownOpen(false);
                    applyFilters("", "", "");
                  }}
                  className="btn-outline-navy"
                >
                  Reset Filters
                </button>
              ) : (
                <button type="button" onClick={openCreate} className="btn-navy">
                  <Plus className="h-4 w-4 text-champagne" />
                  Add New RLA Case
                </button>
              )
            }
          />
        }
      />

      <Pagination
        currentPage={data.page}
        totalPages={data.totalPages}
        buildHref={buildPageHref}
      />

      {/* Preview RLA Case Modal */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Preview RLA Case"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    RLA Case Preview — Sr. No. {previewTarget.serial_number}
                  </p>
                  <h2 className="font-serif text-lg font-normal text-ivory">
                    <CaseTitleText
                      caseTitle={
                        previewTarget.case_title ||
                        previewTarget.petitioner_vs_respondent
                      }
                      petitionerName={previewTarget.petitioner_name}
                      respondentName={previewTarget.respondent_name}
                      petitionerBold={previewTarget.petitioner_bold}
                      respondentBold={previewTarget.respondent_bold}
                      fallback={getRowDisplayTitle(previewTarget)}
                      vsClassName="text-champagne/90"
                    />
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

            <div className="space-y-5 p-6 text-sm">
              <div className="grid gap-4 rounded-sm border border-midnight/10 bg-ivory/65 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Sr. No. &amp; Case Number
                  </p>
                  <p className="mt-1 font-data font-semibold text-midnight">
                    Sr. No. {previewTarget.serial_number}
                    {previewTarget.case_number
                      ? ` • ${previewTarget.case_number}`
                      : ""}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    <Landmark className="h-3 w-3 text-champagne" />
                    Court / Tribunal
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.court_name || "—"}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    <MapPin className="h-3 w-3 text-champagne" />
                    Location
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {previewTarget.location || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    For &amp; Practice Category
                  </p>
                  <p className="mt-1 font-medium text-midnight">
                    {[previewTarget.case_for, previewTarget.category]
                      .filter(Boolean)
                      .join(" • ") || "—"}
                  </p>
                </div>
                <div className="sm:col-span-2 border-t border-midnight/10 pt-3">
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    <UserCheck className="h-3 w-3 text-champagne" />
                    Referred By
                  </p>
                  {previewTarget.referred_by_name ||
                  previewTarget.referred_by_phone ? (
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-midnight">
                      <span className="font-medium">
                        {previewTarget.referred_by_name || "—"}
                      </span>
                      {previewTarget.referred_by_phone && (
                        <a
                          href={`tel:${previewTarget.referred_by_phone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1 font-data text-xs font-medium text-midnight underline decoration-champagne underline-offset-4 hover:text-champagne"
                        >
                          <Phone className="h-3 w-3 text-champagne" />
                          {previewTarget.referred_by_phone}
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-midnight">—</p>
                  )}
                </div>
              </div>

              {(() => {
                const previewPrevDates = normalizePreviousHearingDates(
                  previewTarget.previous_hearing_dates,
                  previewTarget.previous_hearing_date
                );
                return (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-sm border border-midnight/10 bg-white p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate">
                        Previous Hearing{previewPrevDates.length > 1 ? "s" : ""}
                        {previewPrevDates.length > 1
                          ? ` (${previewPrevDates.length})`
                          : ""}
                      </p>
                      {previewPrevDates.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {previewPrevDates.map((d, idx) => (
                            <span
                              key={`${d}-${idx}`}
                              className="inline-flex items-center rounded-sm border border-midnight/10 bg-ivory/80 px-2 py-0.5 font-data text-xs font-semibold text-midnight"
                            >
                              {formatShortDate(d)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 font-data text-xs font-semibold text-midnight">
                          —
                        </p>
                      )}
                    </div>
                    <div className="rounded-sm border border-midnight/10 bg-white p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate">
                        Current Hearing
                      </p>
                      <p className="mt-1 font-data text-xs font-semibold text-midnight">
                        {previewTarget.current_hearing_date
                          ? formatShortDate(previewTarget.current_hearing_date)
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-sm border border-champagne/40 bg-ivory p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedslate">
                        Next Hearing
                      </p>
                      <p className="mt-1 font-data text-xs font-semibold text-midnight">
                        {previewTarget.next_hearing_date
                          ? formatShortDate(previewTarget.next_hearing_date)
                          : "—"}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {previewTarget.summary && (
                <div>
                  <p className="form-label">Legal Summary</p>
                  <div className="whitespace-pre-line rounded-sm border border-midnight/10 bg-ivory/40 p-3.5 text-sm leading-relaxed text-midnight">
                    {previewTarget.summary}
                  </div>
                </div>
              )}

              {previewTarget.outcome && (
                <div className="border-l-2 border-champagne bg-ivory px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-mutedslate">
                    Recorded Outcome / Disposition
                  </p>
                  <p className="mt-1 text-sm font-medium text-midnight">
                    {previewTarget.outcome}
                  </p>
                </div>
              )}

              {previewTarget.pdf_url && (
                <div>
                  <a
                    href={previewTarget.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline-navy px-4 py-2 text-[11px]"
                  >
                    <FileDown className="h-4 w-4 text-champagne" />
                    Open Attached PDF File
                  </a>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  onClick={() => printSingleCase(previewTarget)}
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

      {/* Add New RLA Case / Edit RLA Case Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit RLA Case" : "Add New RLA Case"}
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
            {/* Modal Header with Home Page Scales of Justice Icon */}
            <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-6 py-4 text-ivory">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="font-serif text-xl font-medium">
                  {editing ? "Edit RLA Case" : "Add New RLA Case"}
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
              {/* Auto Serial Number + Case Number */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="rla-serial-number" className="form-label">
                    Serial Number (Auto)
                  </label>
                  <input
                    id="rla-serial-number"
                    type="text"
                    readOnly
                    tabIndex={-1}
                    value={displayedSerialNumber}
                    aria-readonly="true"
                    className="form-input cursor-default bg-ivory/80 font-data font-semibold text-midnight"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="rla-case-number" className="form-label">
                    Case Number
                  </label>
                  <input
                    id="rla-case-number"
                    maxLength={120}
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder="e.g., W.P. No. 12345"
                    className="form-input font-data"
                  />
                </div>
              </div>

              {/* Case Title (Two Input Boxes with V/s in the Center + Bold Checkboxes) */}
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="rla-petitioner" className="form-label mb-0">
                    Case Title
                  </label>
                  <span className="text-[11px] text-mutedslate">
                    Tick checkbox to bold party name
                  </span>
                </div>
                <div className="grid items-center gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="flex items-center gap-2">
                    <input
                      id="rla-petitioner"
                      maxLength={140}
                      value={petitionerName}
                      onChange={(e) => setPetitionerName(e.target.value)}
                      placeholder="Petitioner / Appellant / Plaintiff"
                      aria-label="Petitioner / Appellant / Plaintiff"
                      className={cn(
                        "form-input flex-1 placeholder:font-normal",
                        petitionerBold ? "font-bold text-midnight" : "font-normal"
                      )}
                    />
                    <label
                      htmlFor="rla-petitioner-bold"
                      title="Tick to bold Petitioner name"
                      className={cn(
                        "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors",
                        petitionerBold
                          ? "border-champagne bg-champagne/15"
                          : "border-midnight/20 bg-ivory/70 hover:border-champagne"
                      )}
                    >
                      <input
                        id="rla-petitioner-bold"
                        type="checkbox"
                        checked={petitionerBold}
                        onChange={(e) => setPetitionerBold(e.target.checked)}
                        aria-label="Bold Petitioner name"
                        className="h-3.5 w-3.5 cursor-pointer rounded-sm border-midnight/30 accent-midnight"
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-center">
                    <span className="inline-flex items-center justify-center rounded-sm border border-champagne/50 bg-ivory px-3 py-1.5 font-serif text-sm font-semibold tracking-wide text-midnight">
                      V/s
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="rla-respondent"
                      maxLength={140}
                      value={respondentName}
                      onChange={(e) => setRespondentName(e.target.value)}
                      placeholder="Respondent / Defendant"
                      aria-label="Respondent / Defendant"
                      className={cn(
                        "form-input flex-1 placeholder:font-normal",
                        respondentBold ? "font-bold text-midnight" : "font-normal"
                      )}
                    />
                    <label
                      htmlFor="rla-respondent-bold"
                      title="Tick to bold Respondent name"
                      className={cn(
                        "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors",
                        respondentBold
                          ? "border-champagne bg-champagne/15"
                          : "border-midnight/20 bg-ivory/70 hover:border-champagne"
                      )}
                    >
                      <input
                        id="rla-respondent-bold"
                        type="checkbox"
                        checked={respondentBold}
                        onChange={(e) => setRespondentBold(e.target.checked)}
                        aria-label="Bold Respondent name"
                        className="h-3.5 w-3.5 cursor-pointer rounded-sm border-midnight/30 accent-midnight"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Court / Tribunal (Non-editable Dropdown) + Location */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rla-court-name" className="form-label">
                    Court / Tribunal
                  </label>
                  <select
                    id="rla-court-name"
                    value={courtName}
                    onChange={(e) => setCourtName(e.target.value)}
                    className="form-input"
                  >
                    <option value="">Select Court / Tribunal</option>
                    {COURT_NAME_LIST.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rla-location" className="form-label">
                    Location
                  </label>
                  <input
                    id="rla-location"
                    maxLength={200}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Court Room No. 4, Lahore"
                    className="form-input"
                  />
                </div>
              </div>

              {/* Previous Dates of Hearing (Dynamic Multi-Date with + Button) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="rla-prev-hearing-0" className="form-label mb-0">
                    Previous Dates of Hearing
                  </label>
                  <button
                    type="button"
                    onClick={addPreviousHearingDateField}
                    title="Add another previous date of hearing"
                    className="inline-flex items-center gap-1 rounded-sm border border-champagne/60 bg-ivory px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-champagne/20"
                  >
                    <Plus className="h-3.5 w-3.5 text-champagne" />
                    Add Date
                  </button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {previousHearingDates.map((dateVal, index) => {
                    const isLast = index === previousHearingDates.length - 1;
                    return (
                      <div key={index} className="flex items-center gap-1.5">
                        <input
                          id={`rla-prev-hearing-${index}`}
                          ref={(el) => {
                            prevDateInputRefs.current[index] = el;
                          }}
                          type="date"
                          value={dateVal}
                          onChange={(e) =>
                            updatePreviousHearingDateField(index, e.target.value)
                          }
                          aria-label={`Previous Date of Hearing ${index + 1}`}
                          className="form-input flex-1 px-3 py-2.5 font-data"
                        />
                        {(previousHearingDates.length > 1 || dateVal) && (
                          <button
                            type="button"
                            onClick={() => removePreviousHearingDateField(index)}
                            title={
                              previousHearingDates.length > 1
                                ? "Remove this previous date"
                                : "Clear date"
                            }
                            aria-label={
                              previousHearingDates.length > 1
                                ? `Remove previous date ${index + 1}`
                                : "Clear previous date"
                            }
                            className="inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-sm border border-midnight/15 bg-ivory/70 text-mutedslate transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {isLast && (
                          <button
                            type="button"
                            onClick={addPreviousHearingDateField}
                            title="Add another previous date of hearing"
                            aria-label="Add another previous date of hearing"
                            className="inline-flex h-11 w-10 shrink-0 items-center justify-center rounded-sm border border-champagne/70 bg-midnight text-champagne transition-colors hover:bg-navy"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hearing Dates: Current | Next */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rla-current-hearing" className="form-label">
                    Current Date of Hearing
                  </label>
                  <input
                    id="rla-current-hearing"
                    type="date"
                    value={currentHearingDate}
                    onChange={(e) => setCurrentHearingDate(e.target.value)}
                    className="form-input font-data"
                  />
                </div>

                <div>
                  <label htmlFor="rla-next-hearing" className="form-label">
                    Next Date of Hearing
                  </label>
                  <input
                    id="rla-next-hearing"
                    type="date"
                    value={nextHearingDate}
                    onChange={(e) => setNextHearingDate(e.target.value)}
                    className="form-input font-data"
                  />
                </div>
              </div>

              {/* Referred By (Name & Phone Number) */}
              <div className="rounded-sm border border-midnight/10 bg-ivory/45 p-4">
                <p className="form-label mb-3">Referred By</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rla-referred-by-name"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-mutedslate"
                    >
                      Name
                    </label>
                    <input
                      id="rla-referred-by-name"
                      type="text"
                      maxLength={160}
                      value={referredByName}
                      onChange={(e) => setReferredByName(e.target.value)}
                      placeholder="e.g., Muhammad Usman"
                      className="form-input bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rla-referred-by-phone"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.1em] text-mutedslate"
                    >
                      Phone Number
                    </label>
                    <input
                      id="rla-referred-by-phone"
                      type="tel"
                      inputMode="tel"
                      maxLength={40}
                      value={referredByPhone}
                      onChange={(e) => setReferredByPhone(e.target.value)}
                      placeholder="e.g., 0300-1234567"
                      className="form-input bg-white font-data"
                    />
                  </div>
                </div>
              </div>

              {/* FOR Dropdown + Practice Category */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rla-for" className="form-label">
                    For
                  </label>
                  <select
                    id="rla-for"
                    value={caseFor}
                    onChange={(e) =>
                      setCaseFor(e.target.value as CaseForOption | "")
                    }
                    className="form-input"
                  >
                    <option value="">Select Purpose</option>
                    {CASE_FOR_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rla-category-name" className="form-label">
                    Practice Category
                  </label>
                  <select
                    id="rla-category-name"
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

              {/* Year + Publication Status */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rla-year" className="form-label">
                    Year
                  </label>
                  <input
                    id="rla-year"
                    maxLength={4}
                    pattern="\d{4}"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2026"
                    className="form-input font-data"
                  />
                </div>

                <div>
                  <label htmlFor="rla-publish" className="form-label">
                    Publication Status
                  </label>
                  <select
                    id="rla-publish"
                    value={isPublished ? "published" : "draft"}
                    onChange={(e) =>
                      setIsPublished(e.target.value === "published")
                    }
                    className="form-input"
                  >
                    <option value="published">Published (Public)</option>
                    <option value="draft">Draft (Admin Only)</option>
                  </select>
                </div>
              </div>

              {/* Legal Summary */}
              <div>
                <label htmlFor="rla-summary" className="form-label">
                  Legal Summary
                </label>
                <textarea
                  id="rla-summary"
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise factual background, key statutory issues, and judicial reasoning..."
                  className="form-input"
                />
              </div>

              {/* Recorded Outcome / Disposition */}
              <div>
                <label htmlFor="rla-outcome" className="form-label">
                  Recorded Outcome / Disposition
                </label>
                <input
                  id="rla-outcome"
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="e.g., Petition allowed; impugned notice set aside."
                  className="form-input"
                />
              </div>

              {/* Attach File (PDF) */}
              <FileUploader
                label="Attach File (PDF)"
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
                  {saving
                    ? "Saving Case..."
                    : editing
                      ? "Save Changes"
                      : "Save RLA Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ProtectedDeleteDialog
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget ? getRowDisplayTitle(deleteTarget) : ""}
        itemTypeLabel="RLA Case"
        isLoading={deleting}
        onConfirmDelete={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
