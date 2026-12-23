import {
  LEGAL_DISCLAIMER_EN,
  LEGAL_DISCLAIMER_UR,
  type LegalTemplateItem,
  type TemplateLanguage,
} from "@/data/legal-templates";
import { CANONICAL_SITE_URL } from "@/config/site";
import type { ResolvedFirmConfig } from "@/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBodyToLegalHtml(body: string, isRtl: boolean): string {
  const blocks = body
    .trim()
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block, idx) => {
      if (/^={5,}$/.test(block) || /^-{3,}$/.test(block)) {
        return `<hr class="section-rule" />`;
      }

      const lines = block.split("\n");
      const firstLine = lines[0]?.trim() ?? "";

      // Detect main document title (first block) or major uppercase/numbered section heading
      const isFirstTitle = idx === 0;
      const isSectionHeading =
        lines.length === 1 &&
        (/^[0-9]+\.\s+/.test(firstLine) ||
          /^(RECITALS|GROUNDS|PRAYER|FINAL DEMAND|FORMAL DEMAND|VERIFICATION|WITNESSES|PART [I|V]+|DESCRIPTION OF|PARTICULARS OF)/i.test(
            firstLine
          ) ||
          /^(تمہید|وجوہات|استدعا|حتمی مطالبہ|تصدیق|گواہ شد|حصہ اول|حصہ دوم)/.test(
            firstLine
          ));

      const renderedLines = lines
        .map((line) => escapeHtml(line))
        .join("<br />");

      if (isFirstTitle) {
        return `<h1 class="doc-title">${renderedLines}</h1>`;
      }
      if (isSectionHeading) {
        return `<h2 class="clause-heading">${renderedLines}</h2>`;
      }
      return `<p class="clause-body${isRtl ? " rtl-para" : ""}">${renderedLines}</p>`;
    })
    .join("\n");
}

function buildPrintableDocumentHtml(
  template: LegalTemplateItem,
  language: TemplateLanguage,
  firmConfig: ResolvedFirmConfig,
  forWord: boolean
): string {
  const isRtl = language === "ur";
  const version = template[language];
  const dirAttr = isRtl ? "rtl" : "ltr";
  const langAttr = isRtl ? "ur" : "en";
  const firmName = firmConfig.firmName || "Rehmat Law Associates";
  const siteUrl = (firmConfig.siteUrl || CANONICAL_SITE_URL).replace(/\/+$/, "");
  const contactLine = [
    "Lahore, Punjab, Pakistan",
    firmConfig.phone?.trim() || "+92-300-4580897",
    siteUrl,
  ].join("  •  ");

  const fontLink = !forWord && isRtl
    ? `<link rel="preconnect" href="https://fonts.googleapis.com" />
       <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
       <link href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap" rel="stylesheet" />`
    : "";

  const wordNamespaces = forWord
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"`
    : "";

  const wordXmlSettings = forWord
    ? `<!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->`
    : "";

  const baseFontFamily = isRtl
    ? `'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Alvi Nastaleeq', 'Tahoma', serif`
    : `Georgia, 'Times New Roman', Times, serif`;

  const bodyHtml = formatBodyToLegalHtml(version.content, isRtl);

  return `<!DOCTYPE html>
<html ${wordNamespaces} lang="${langAttr}" dir="${dirAttr}">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>${escapeHtml(version.title)} — ${escapeHtml(firmName)}</title>
    ${fontLink}
    ${wordXmlSettings}
    <style>
      @page {
        size: A4;
        margin: 20mm 18mm 20mm 18mm;
      }
      body {
        margin: 0;
        padding: ${forWord ? "0" : "24px 32px"};
        color: #0A1128;
        background: #FFFFFF;
        font-family: ${baseFontFamily};
        font-size: ${isRtl ? "13.5pt" : "11pt"};
        line-height: ${isRtl ? "2.25" : "1.6"};
        direction: ${dirAttr};
        text-align: ${isRtl ? "right" : "left"};
      }
      .letterhead {
        border-bottom: 2px solid #C5A059;
        padding-bottom: 10px;
        margin-bottom: 18px;
        text-align: center;
        direction: ltr;
        font-family: Georgia, 'Times New Roman', serif;
      }
      .letterhead-firm {
        font-size: 16pt;
        font-weight: 700;
        letter-spacing: 1.5px;
        text-transform: uppercase;
        color: #0A1128;
        margin: 0;
      }
      .letterhead-sub {
        font-size: 9pt;
        letter-spacing: 1.2px;
        text-transform: uppercase;
        color: #8A6B2F;
        margin: 3px 0 0 0;
      }
      .letterhead-contact {
        font-size: 8.5pt;
        color: #475569;
        margin: 5px 0 0 0;
      }
      .meta-strip {
        background: #FAF9F6;
        border: 1px solid #E2DCCD;
        padding: 8px 12px;
        margin-bottom: 18px;
        font-size: ${isRtl ? "10.5pt" : "9.5pt"};
        line-height: ${isRtl ? "1.95" : "1.45"};
        color: #334155;
      }
      .doc-title {
        font-size: ${isRtl ? "16pt" : "13.5pt"};
        font-weight: 700;
        text-align: center;
        margin: 8px 0 16px 0;
        color: #0A1128;
        line-height: ${isRtl ? "2.2" : "1.4"};
      }
      .clause-heading {
        font-size: ${isRtl ? "13.5pt" : "11.5pt"};
        font-weight: 700;
        margin: 14px 0 6px 0;
        color: #0A1128;
      }
      .clause-body {
        margin: 0 0 11px 0;
        text-align: ${isRtl ? "right" : "justify"};
      }
      .section-rule {
        border: none;
        border-top: 1px solid #CBD5E1;
        margin: 18px 0;
      }
      .disclaimer-box {
        margin-top: 26px;
        padding-top: 12px;
        border-top: 1.5px solid #C5A059;
        font-size: 8.5pt;
        line-height: 1.55;
        color: #475569;
      }
      .disclaimer-en {
        direction: ltr;
        text-align: left;
        font-family: Georgia, 'Times New Roman', serif;
        margin: 0 0 8px 0;
      }
      .disclaimer-ur {
        direction: rtl;
        text-align: right;
        font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', Tahoma, serif;
        font-size: 10pt;
        line-height: 2.05;
        margin: 0;
      }
      @media print {
        body {
          padding: 0;
        }
      }
    </style>
  </head>
  <body>
    <header class="letterhead">
      <p class="letterhead-firm">${escapeHtml(firmName)}</p>
      <p class="letterhead-sub">Advocates &amp; Corporate Legal Consultants</p>
      <p class="letterhead-contact">${escapeHtml(contactLine)}</p>
    </header>

    <div class="meta-strip">
      <strong>${isRtl ? "قانونی حوالہ:" : "Governing Statutory Framework:"}</strong>
      ${escapeHtml(version.governingLaw)}
    </div>

    <main>
      ${bodyHtml}
    </main>

    <footer class="disclaimer-box">
      <p class="disclaimer-en"><strong>${escapeHtml(LEGAL_DISCLAIMER_EN)}</strong></p>
      <p class="disclaimer-ur">${escapeHtml(LEGAL_DISCLAIMER_UR)}</p>
    </footer>
  </body>
</html>`;
}

/**
 * Generates and downloads an MS Word compatible `.doc` file with UTF-8 BOM
 * and native RTL support when Urdu is selected.
 */
export function downloadTemplateAsWord(
  template: LegalTemplateItem,
  language: TemplateLanguage,
  firmConfig: ResolvedFirmConfig
): void {
  const html = buildPrintableDocumentHtml(template, language, firmConfig, true);
  // Prepend UTF-8 BOM (\uFEFF) so MS Word decodes Urdu/Unicode without garbling
  const blob = new Blob(["\uFEFF", html], {
    type: "application/msword;charset=utf-8",
  });
  const langSuffix = language === "ur" ? "Urdu" : "English";
  const fileName = `Rehmat-Law-${template.fileStem}-${langSuffix}.doc`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Prints or saves the selected English or Urdu draft as a clean A4 PDF
 * via an isolated hidden print iframe (popup-blocker safe).
 */
export function printTemplateAsPdf(
  template: LegalTemplateItem,
  language: TemplateLanguage,
  firmConfig: ResolvedFirmConfig
): void {
  const html = buildPrintableDocumentHtml(template, language, firmConfig, false);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";

  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    cleanup();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.addEventListener("afterprint", cleanup, { once: true });
    win.focus();
    win.print();
    // Fallback cleanup if browser does not fire afterprint
    window.setTimeout(cleanup, 60000);
  };

  // Wait briefly for Noto Nastaliq Urdu font loading before opening Print/PDF dialog
  const fontReadyPromise = doc.fonts?.ready ?? Promise.resolve();
  Promise.race([
    fontReadyPromise,
    new Promise((resolve) => window.setTimeout(resolve, 1200)),
  ]).then(() => {
    window.setTimeout(triggerPrint, 120);
  });
}
