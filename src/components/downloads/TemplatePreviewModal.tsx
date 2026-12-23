import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  Copy,
  FileDown,
  Printer,
  Scale,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  LEGAL_DISCLAIMER_EN,
  LEGAL_DISCLAIMER_UR,
  type LegalTemplateItem,
  type TemplateLanguage,
} from "@/data/legal-templates";
import { cn } from "@/lib/utils/cn";
import type { ResolvedFirmConfig } from "@/types";

interface TemplatePreviewModalProps {
  template: LegalTemplateItem | null;
  language: TemplateLanguage;
  firmConfig: ResolvedFirmConfig;
  onChangeLanguage: (lang: TemplateLanguage) => void;
  onDownloadWord: (template: LegalTemplateItem, lang: TemplateLanguage) => void;
  onPrintPdf: (template: LegalTemplateItem, lang: TemplateLanguage) => void;
  onClose: () => void;
}

function renderWithHighlightedBrackets(text: string): ReactNode {
  const parts = text.split(/(\[[^\]\n]+\])/g);
  return parts.map((part, i) =>
    part.startsWith("[") && part.endsWith("]") ? (
      <span
        key={i}
        className="rounded-sm bg-champagne/20 px-1 py-0.5 font-semibold text-midnight"
      >
        {part}
      </span>
    ) : (
      part
    )
  );
}

export function TemplatePreviewModal({
  template,
  language,
  firmConfig,
  onChangeLanguage,
  onDownloadWord,
  onPrintPdf,
  onClose,
}: TemplatePreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!template) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [template, onClose]);

  if (!template) return null;

  const isRtl = language === "ur";
  const version = template[language];
  const langLabel = isRtl ? "Urdu" : "English";

  const paragraphs = version.content
    .trim()
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  async function handleCopyDraft() {
    try {
      await navigator.clipboard.writeText(version.content);
      setCopied(true);
      toast.success(`${langLabel} draft text copied to clipboard.`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy draft to clipboard.");
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-preview-title"
      onClick={onClose}
      className="fixed inset-0 z-[65] flex items-center justify-center bg-midnight/80 p-3 backdrop-blur-sm sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm border border-champagne/40 bg-white shadow-editorial-lg"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-midnight px-4 py-3.5 text-ivory sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="font-data text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
              {template.code} &bull; Bilingual Legal Draft Preview
            </p>
            <h2
              id="template-preview-title"
              className={cn(
                "mt-0.5 truncate text-base font-medium text-ivory sm:text-lg",
                isRtl ? "font-urdu text-left leading-normal" : "font-serif"
              )}
              dir={isRtl ? "rtl" : "ltr"}
            >
              {version.title}
            </h2>
          </div>

          {/* Instant English | اردو Toggle + Close */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div
              role="group"
              aria-label="Draft language selector"
              className="inline-flex rounded-sm border border-champagne/45 bg-navy p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeLanguage("en")}
                className={cn(
                  "rounded-sm px-3 py-1 text-xs font-semibold transition-colors",
                  language === "en"
                    ? "bg-champagne text-midnight"
                    : "text-ivory/80 hover:text-champagne"
                )}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage("ur")}
                className={cn(
                  "rounded-sm px-3 py-1 text-xs font-semibold transition-colors",
                  language === "ur"
                    ? "bg-champagne text-midnight"
                    : "text-ivory/80 hover:text-champagne"
                )}
              >
                اردو
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close draft preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 text-ivory/80 transition-colors hover:border-champagne hover:text-champagne"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-midnight/10 bg-ivory px-4 py-2.5 sm:px-6">
          <p className="text-[11px] text-mutedslate">
            <strong className="font-semibold text-midnight">Governing Law:</strong>{" "}
            <span dir={isRtl ? "rtl" : "ltr"}>{version.governingLaw}</span>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyDraft()}
              className="inline-flex items-center gap-1.5 rounded-sm border border-midnight/15 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:text-navy"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-champagne" />
              )}
              {copied ? "Copied" : "Copy Text"}
            </button>

            <button
              type="button"
              onClick={() => onPrintPdf(template, language)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-midnight/20 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-ivory"
            >
              <Printer className="h-3.5 w-3.5 text-champagne" />
              Print / PDF
            </button>

            <button
              type="button"
              onClick={() => onDownloadWord(template, language)}
              className="btn-navy px-3.5 py-1.5 text-[11px]"
            >
              <FileDown className="h-3.5 w-3.5 text-champagne" />
              Download Word (.doc)
            </button>
          </div>
        </div>

        {/* Scrollable Legal Stationery Preview */}
        <div className="flex-1 overflow-y-auto bg-[#F4F2EC] p-4 sm:p-7">
          <div className="mx-auto max-w-3xl rounded-sm border border-midnight/12 bg-white p-6 shadow-editorial sm:p-10">
            {/* Chambers Stationery Header */}
            <div className="mb-6 border-b-2 border-champagne/70 pb-4 text-center">
              <div className="inline-flex items-center gap-2 text-midnight">
                <Scale className="h-4 w-4 text-champagne" aria-hidden="true" />
                <span className="font-serif text-sm font-bold uppercase tracking-[0.16em] sm:text-base">
                  {firmConfig.firmName}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                Advocates &amp; Corporate Legal Consultants &bull; Lahore, Pakistan
              </p>
            </div>

            {/* Draft Body (Strict LTR or RTL + Nastaliq Urdu) */}
            <div
              dir={isRtl ? "rtl" : "ltr"}
              lang={isRtl ? "ur" : "en"}
              className={cn(
                "space-y-4 text-midnight",
                isRtl
                  ? "font-urdu text-[16px] sm:text-[17px]"
                  : "font-serif text-[14px] leading-[1.75] sm:text-[15px]"
              )}
            >
              {paragraphs.map((block, index) => {
                if (/^={5,}$/.test(block) || /^-{3,}$/.test(block)) {
                  return (
                    <hr
                      key={index}
                      className="my-5 border-t border-midnight/20"
                    />
                  );
                }

                const isMainTitle = index === 0;
                return (
                  <p
                    key={index}
                    className={cn(
                      "whitespace-pre-line",
                      isMainTitle
                        ? "text-center font-bold text-midnight"
                        : isRtl
                          ? "text-right"
                          : "text-left"
                    )}
                  >
                    {renderWithHighlightedBrackets(block)}
                  </p>
                );
              })}
            </div>

            {/* Mandatory Bilingual Legal Disclaimer inside Preview */}
            <div className="mt-8 rounded-sm border border-amber-300/70 bg-amber-50/70 p-4 text-xs text-midnight/85">
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-800"
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <p className="leading-relaxed">{LEGAL_DISCLAIMER_EN}</p>
                  <p className="font-urdu text-[13px] leading-[2.05] text-midnight/90">
                    {LEGAL_DISCLAIMER_UR}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Non-Intrusive Lawyer Customization Footer */}
        <div className="flex flex-col items-start justify-between gap-3 border-t border-champagne/30 bg-midnight px-4 py-3.5 text-ivory sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0">
            <p className="font-serif text-sm font-medium text-ivory">
              Need This Draft Customized or Attested by a Lawyer in Lahore?
            </p>
            <p className="text-[11px] text-ivory/70">
              Have an advocate from {firmConfig.firmName} review, stamp, or
              tailor this document for your exact case.
            </p>
          </div>
          <Link
            to={`/contact?practiceArea=${encodeURIComponent("Legal Advisory, Drafting, Vetting & Revocation")}`}
            onClick={onClose}
            className="btn-gold shrink-0 px-4 py-2.5 text-[11px]"
          >
            Consult an Advocate
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
