import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ChambersBackupPayload } from "@/lib/backup/types";
import { normalizePreviousHearingDates } from "@/lib/utils/rla-case";

function formatDateDisplay(value: string | null | undefined): string {
  if (!value) return "—";
  const str = value.trim();
  if (!str) return "—";
  const parsed = new Date(str.length === 10 ? `${str}T00:00:00Z` : str);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Generates and downloads an archival landscape A4 Chambers Backup PDF Report
 * directly in the browser from the authenticated JSON backup snapshot.
 */
export function downloadChambersBackupPdf(backup: ChambersBackupPayload): void {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [10, 17, 40];
  const gold: [number, number, number] = [197, 160, 89];
  const slate: [number, number, number] = [71, 85, 105];

  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.8);
  doc.line(0, 28, pageWidth, 28);

  doc.setTextColor(250, 249, 246);
  doc.setFont("times", "bold");
  doc.setFontSize(17);
  doc.text("REHMAT LAW ASSOCIATES", 14, 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(197, 160, 89);
  doc.text("ADVOCATES & LEGAL CONSULTANTS  |  LAHORE, PAKISTAN", 14, 18);

  doc.setTextColor(250, 249, 246);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("COMPLETE CHAMBERS DATA BACKUP", pageWidth - 14, 12, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(215, 222, 232);
  doc.text(
    `Generated: ${formatDateDisplay(backup.exportedAt)}  |  By: ${backup.exportedBy}`,
    pageWidth - 14,
    18,
    { align: "right" }
  );

  const summaryLine = `RLA Cases: ${backup.counts.rlaCases}   |   Tracked Cases: ${backup.counts.trackedCases}   |   Inquiries: ${backup.counts.inquiries}   |   Legal Videos: ${backup.counts.legalVideos}   |   Deleted Archive: ${backup.counts.deletedRecords}`;
  doc.setFillColor(244, 241, 234);
  doc.rect(14, 33, pageWidth - 28, 9, "F");
  doc.setTextColor(...navy);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(summaryLine, 18, 38.8);

  let cursorY = 48;

  const getNextY = (fallback: number) => {
    const last = (doc as unknown as { lastAutoTable?: { finalY?: number } })
      .lastAutoTable;
    return (last?.finalY ?? fallback) + 10;
  };

  const renderSectionTitle = (title: string) => {
    if (cursorY > 175) {
      doc.addPage();
      cursorY = 18;
    }
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...navy);
    doc.text(title, 14, cursorY);
    doc.setDrawColor(...gold);
    doc.setLineWidth(0.4);
    doc.line(14, cursorY + 1.8, pageWidth - 14, cursorY + 1.8);
    cursorY += 5;
  };

  renderSectionTitle(`1. RLA Cases Docket (${backup.data.rla_cases.length})`);
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Case No.",
        "Case Title",
        "Court & Location",
        "For",
        "Hearing Dates",
        "Outcome",
      ],
    ],
    body:
      backup.data.rla_cases.length > 0
        ? backup.data.rla_cases.map((r, idx) => {
            const titleText =
              r.case_title?.trim() ||
              [r.petitioner_name, r.respondent_name].filter(Boolean).join(" V/s ") ||
              "—";
            const caseNo = [r.case_number, r.year ?? r.case_year]
              .filter(Boolean)
              .join(" / ");
            const courtLoc = [r.court_name, r.location].filter(Boolean).join("\n");
            const prevDates = normalizePreviousHearingDates(
              r.previous_hearing_dates,
              r.previous_hearing_date
            );
            const hearings = [
              prevDates.length > 0
                ? `Prev: ${prevDates.map((d) => formatDateDisplay(d)).join(", ")}`
                : null,
              r.current_hearing_date
                ? `Curr: ${formatDateDisplay(r.current_hearing_date)}`
                : null,
              r.next_hearing_date
                ? `Next: ${formatDateDisplay(r.next_hearing_date)}`
                : null,
            ]
              .filter(Boolean)
              .join("\n");
            return [
              String(idx + 1),
              caseNo || "—",
              titleText,
              courtLoc || "—",
              r.case_for || "—",
              hearings || "—",
              r.outcome || r.case_status || "—",
            ];
          })
        : [["—", "No RLA cases recorded.", "", "", "", "", ""]],
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: navy,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: navy,
      textColor: [250, 249, 246],
      fontStyle: "bold",
      fontSize: 7.5,
    },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 32 },
      4: { cellWidth: 22 },
      5: { cellWidth: 42 },
    },
  });
  cursorY = getNextY(cursorY);

  renderSectionTitle(
    `2. Tracked Cases Registry (${backup.data.tracked_cases.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Court",
        "Case No. / Year",
        "Case Title / Parties",
        "Next Hearing",
        "Bench / Judge",
        "Status",
      ],
    ],
    body:
      backup.data.tracked_cases.length > 0
        ? backup.data.tracked_cases.map((r, idx) => [
            String(idx + 1),
            r.court_name || r.court_code,
            `${r.case_number} / ${r.case_year}`,
            r.case_title || r.petitioner_vs_respondent || "—",
            r.next_hearing_date || "—",
            r.bench_judge || "—",
            r.case_status || "—",
          ])
        : [["—", "No tracked cases recorded.", "", "", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 } },
  });
  cursorY = getNextY(cursorY);

  renderSectionTitle(
    `3. Client Consultation Inquiries (${backup.data.inquiries.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Client Name",
        "Phone",
        "Email",
        "Status",
        "Date",
        "Matter Summary",
      ],
    ],
    body:
      backup.data.inquiries.length > 0
        ? backup.data.inquiries.map((r, idx) => [
            String(idx + 1),
            r.full_name,
            r.phone,
            r.email || "—",
            r.status.toUpperCase(),
            formatDateDisplay(r.created_at),
            r.message,
          ])
        : [["—", "No inquiries recorded.", "", "", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 }, 6: { cellWidth: 85 } },
  });
  cursorY = getNextY(cursorY);

  renderSectionTitle(
    `4. Legal Insights Video Library (${backup.data.legal_videos.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [["Sr. No.", "Video Title", "Source / URL", "Visibility", "Added On"]],
    body:
      backup.data.legal_videos.length > 0
        ? backup.data.legal_videos.map((r, idx) => [
            String(idx + 1),
            r.title?.trim() || "Legal Insight Video",
            [r.youtube_url, r.video_url].filter(Boolean).join("\n") || "—",
            r.is_published ? "Published" : "Draft",
            formatDateDisplay(r.created_at),
          ])
        : [["—", "No legal videos recorded.", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 } },
  });
  cursorY = getNextY(cursorY);

  renderSectionTitle(
    `5. Deleted Cases Archive (${backup.data.deleted_records.length})`
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 14, right: 14 },
    head: [
      [
        "Sr. No.",
        "Source Folder",
        "Reference No.",
        "Title",
        "Court / Area",
        "Deleted On",
      ],
    ],
    body:
      backup.data.deleted_records.length > 0
        ? backup.data.deleted_records.map((r, idx) => [
            String(idx + 1),
            r.source_table,
            r.case_number || "—",
            r.title || "—",
            r.court_name || "—",
            formatDateDisplay(r.deleted_at),
          ])
        : [["—", "No deleted archive records.", "", "", "", ""]],
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: navy },
    headStyles: { fillColor: navy, textColor: [250, 249, 246], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 249, 246] },
    columnStyles: { 0: { cellWidth: 14 } },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...slate);
    doc.text(
      `Rehmat Law Associates — Confidential Chambers Backup   |   Page ${p} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 7,
      { align: "center" }
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`rla-backup-${stamp}.pdf`);
}
