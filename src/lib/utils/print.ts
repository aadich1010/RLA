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
  const win = window.open("", "_blank", "width=1024,height=760");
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
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: ${landscape ? "A4 landscape" : "A4 portrait"}; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0A1128;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0A1128;
      padding-bottom: 10px;
      margin-bottom: 16px;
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
      margin: 2px 0 0;
      font-weight: 600;
    }
    .meta {
      text-align: right;
      font-size: 11px;
      color: #475569;
    }
    h2 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 15px;
      margin: 0 0 10px;
      color: #0A1128;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 7px 9px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #F4F1EA;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #334155;
      font-weight: 700;
    }
    .detail-label {
      width: 28%;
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
      padding: 1px 6px;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .muted { color: #64748B; font-size: 11px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="brand-title">Rehmat Law Associates</p>
      <p class="brand-sub">Advocates &amp; Legal Consultants — Lahore, Pakistan</p>
    </div>
    <div class="meta">
      <div><strong>${escapeHtml(docketLabel)}</strong></div>
      <div>Printed: ${escapeHtml(printedOn)}</div>
    </div>
  </div>
  ${bodyHtml}
  <script>
    window.onload = function() {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`);
  win.document.close();
}

export function printDetailSheet(params: {
  documentTitle: string;
  heading: string;
  docketLabel?: string;
  rows: Array<{ label: string; value: string | number | null | undefined; preWrap?: boolean }>;
}) {
  const rowsHtml = params.rows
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
