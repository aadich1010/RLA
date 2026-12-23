import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Phone, Scale, ShieldCheck, X } from "lucide-react";
import type { LegalTemplateItem, TemplateLanguage } from "@/data/legal-templates";
import { buildTelUrl } from "@/lib/utils/format";
import type { ResolvedFirmConfig } from "@/types";

interface PostDownloadConsultModalProps {
  open: boolean;
  template: LegalTemplateItem | null;
  language: TemplateLanguage;
  actionType: "doc" | "pdf";
  firmConfig: ResolvedFirmConfig;
  onClose: () => void;
}

export function PostDownloadConsultModal({
  open,
  template,
  language,
  actionType,
  firmConfig,
  onClose,
}: PostDownloadConsultModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open || !template) return null;

  const langLabel = language === "ur" ? "Urdu" : "English";
  const displayPhone = firmConfig.phone?.trim() || "+92-300-4580897";
  const telHref = buildTelUrl(displayPhone);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-download-cta-title"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-midnight/65 p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-sm border border-champagne/45 bg-white shadow-editorial-lg"
      >
        {/* Top Confirmation Strip */}
        <div className="flex items-center justify-between border-b border-white/10 bg-midnight px-5 py-3.5 text-ivory">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {actionType === "doc"
                ? `Word (.doc) Draft Downloaded (${langLabel})`
                : `Print / Save as PDF Ready (${langLabel})`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss consultation prompt"
            className="rounded-sm p-1 text-ivory/70 transition-colors hover:bg-white/10 hover:text-ivory"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Consultation Body */}
        <div className="p-6 sm:p-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-sm border border-champagne/40 bg-ivory px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-midnight">
            <Scale className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
            Advocate Review &amp; Attestation — Lahore
          </div>

          <h2
            id="post-download-cta-title"
            className="font-serif text-xl font-semibold leading-snug text-midnight sm:text-2xl"
          >
            Need This Draft Customized or Attested by a Lawyer in Lahore?
          </h2>

          <p className="mt-2.5 text-sm leading-relaxed text-mutedslate">
            Avoid legal loopholes. Have an advocate from{" "}
            <strong className="font-semibold text-midnight">
              {firmConfig.firmName}
            </strong>{" "}
            review, stamp, or tailor{" "}
            <strong className="font-semibold text-midnight">
              {template.en.title}
            </strong>{" "}
            ({langLabel}) for your exact case.
          </p>

          <div className="mt-4 flex items-center gap-2 rounded-sm border border-midnight/10 bg-ivory/70 px-3.5 py-2.5 text-xs text-midnight/80">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-champagne"
              aria-hidden="true"
            />
            <span>
              Confidential review, e-Stamp guidance, notarization &amp; High
              Court / District Court filing support.
            </span>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              to={`/contact?practiceArea=${encodeURIComponent("Legal Advisory, Drafting, Vetting & Revocation")}`}
              onClick={onClose}
              className="btn-gold flex-1 px-5 py-3 text-xs"
            >
              Book Consultation
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {telHref && (
              <a
                href={telHref}
                className="btn-outline-navy px-4 py-3 text-xs"
              >
                <Phone className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                Call Chambers
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
