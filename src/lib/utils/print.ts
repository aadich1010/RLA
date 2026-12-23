import { toast } from "sonner";

export function escapeHtml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const str = String(value).trim();
  if (!str) return "—";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function openPrintDocument(
  title: string,
  bodyHtml: string,
  options?: { landscape?: boolean; docketLabel?: string }
) {
  const landscape = Boolean(options?.landscape);
  const docketLabel = options?.docketLabel ?? "Rehmat Law Associates";
  const win = window.open("", "_blank", "width=1120,height=820,scrollbars=yes,resizable=yes");
  if (!win) {
    toast.error("Pop-up blocked. Please allow pop-ups in your browser to print.");
    return;
  }

  const printedOn = new Date().toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  win.document.open();
  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: ${landscape ? "A4 landscape" : "A4 portrait"}; margin: 14mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #F4F2EC;
      color: #0A1128;
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 12.5px;
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .screen-toolbar {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      max-width: ${landscape ? "1120px" : "920px"};
      margin: 18px auto 0;
      padding: 0 20px;
    }
    .toolbar-btn {
      appearance: none;
      border: 1px solid #0A1128;
      background: #0A1128;
      color: #FAF9F6;
      padding: 8px 16px;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      border-radius: 2px;
      cursor: pointer;
    }
    .toolbar-btn.secondary {
      background: #FFFFFF;
      color: #0A1128;
      border-color: #CBD5E1;
    }
    .page-sheet {
      max-width: ${landscape ? "1120px" : "920px"};
      margin: 14px auto 32px;
      padding: 28px 34px;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      box-shadow: 0 10px 30px -16px rgba(10, 17, 40, 0.16);
      overflow-x: auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 16px;
      border-bottom: 2px solid #0A1128;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }
    .brand-block {
      min-width: 240px;
      flex: 1 1 auto;
    }
    .brand-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin: 0;
    }
    .brand-sub {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      color: #8C6B2A;
      margin: 3px 0 0;
      font-weight: 600;
    }
    .meta {
      flex: 0 0 auto;
      text-align: right;
      font-size: 11px;
      color: #475569;
      white-space: nowrap;
      padding-left: 12px;
    }
    h2 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 15.5px;
      margin: 0 0 12px;
      color: #0A1128;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      table-layout: auto;
    }
    thead {
      display: table-header-group;
    }
    tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
      overflow-wrap: break-word;
      word-break: break-word;
    }
    th {
      background: #F4F1EA;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #334155;
      font-weight: 700;
      white-space: nowrap;
      word-break: normal;
      overflow-wrap: normal;
    }
    .detail-label {
      width: 30%;
      min-width: 170px;
      background: #FAF9F6;
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #334155;
    }
    .badge {
      display: inline-block;
      border: 1px solid #C5A059;
      background: #FAF9F6;
      padding: 2px 7px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .muted { color: #64748B; font-size: 11px; }
    @media print {
      html, body {
        background: #FFFFFF;
      }
      .screen-toolbar {
        display: none !important;
      }
      .page-sheet {
        max-width: none;
        width: 100%;
        margin: 0;
        padding: 0;
        border: none;
        box-shadow: none;
        overflow: visible;
      }
      .header {
        flex-wrap: nowrap;
      }
    }
  </style>
</head>
<body>
  <div class="screen-toolbar">
    <button type="button" id="rla-print-close-btn" class="toolbar-btn secondary">Close</button>
    <button type="button" id="rla-print-run-btn" class="toolbar-btn">Print Document</button>
  </div>
  <div class="page-sheet">
    <div class="header">
      <div class="brand-block">
        <p class="brand-title">Rehmat Law Associates</p>
        <p class="brand-sub">Advocates &amp; Legal Consultants — Lahore, Pakistan</p>
      </div>
      <div class="meta">
        <div><strong>${escapeHtml(docketLabel)}</strong></div>
        <div>Printed: ${escapeHtml(printedOn)}</div>
      </div>
    </div>
    ${bodyHtml}
  </div>
</body>
</html>`);
  win.document.close();

  // Bind toolbar actions and trigger print programmatically without inline scripts (CSP script-src 'self' compliant)
  const closeBtn = win.document.getElementById("rla-print-close-btn");
  const printBtn = win.document.getElementById("rla-print-run-btn");
  closeBtn?.addEventListener("click", () => win.close());
  printBtn?.addEventListener("click", () => win.print());

  try {
    win.opener = null;
  } catch {
    // Ignore read-only opener environments
  }

  window.setTimeout(() => {
    if (!win.closed) {
      win.focus();
      win.print();
    }
  }, 150);
}

export function printDetailSheet(params: {
  documentTitle: string;
  heading: string;
  docketLabel?: string;
  rows: Array<{ label: string; value: string | number | null | undefined; preWrap?: boolean }>;
}) {
  const rowsHtml = params.rows
    .filter((r) => !/\bcategory\b/i.test(r.label))
    .map(
      (r) =>
        `<tr><td class="detail-label">${escapeHtml(r.label)}</td><td${
          r.preWrap ? ' style="white-space:pre-line;"' : ""
        }>${escapeHtml(r.value)}</td></tr>`
    )
    .join("");

  const bodyHtml = `
    <h2>${escapeHtml(params.heading)}</h2>
    <table>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  openPrintDocument(params.documentTitle, bodyHtml, {
    landscape: false,
    docketLabel: params.docketLabel ?? "Chambers Record",
  });
}
