import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  ChevronDown,
  Eye,
  FileDown,
  FileText,
  Languages,
  Printer,
  Scale,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { JsonLd } from "@/components/ui/JsonLd";
import { TemplatePreviewModal } from "@/components/downloads/TemplatePreviewModal";
import { PostDownloadConsultModal } from "@/components/downloads/PostDownloadConsultModal";
import {
  DOWNLOADS_FAQS,
  LEGAL_DISCLAIMER_EN,
  LEGAL_DISCLAIMER_UR,
  LEGAL_TEMPLATES,
  LEGAL_TEMPLATE_CATEGORIES,
  type LegalTemplateCategoryId,
  type LegalTemplateItem,
  type TemplateLanguage,
} from "@/data/legal-templates";
import {
  downloadTemplateAsWord,
  printTemplateAsPdf,
} from "@/lib/templates/export-draft";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { buildBreadcrumbJsonLd, buildFaqPageJsonLd } from "@/lib/seo/json-ld";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import { cn } from "@/lib/utils/cn";

export function DownloadsPage() {
  const { firmConfig } = useSiteConfig();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | LegalTemplateCategoryId
  >("all");
  const [defaultLang, setDefaultLang] = useState<TemplateLanguage>("en");
  const [cardLanguages, setCardLanguages] = useState<
    Record<string, TemplateLanguage>
  >({});

  // Preview Modal state
  const [previewState, setPreviewState] = useState<{
    template: LegalTemplateItem;
    language: TemplateLanguage;
  } | null>(null);

  // Post-Download Lead Capture state
  const [postDownloadState, setPostDownloadState] = useState<{
    template: LegalTemplateItem;
    language: TemplateLanguage;
    actionType: "doc" | "pdf";
  } | null>(null);

  // FAQ accordion state
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  usePageMeta({
    fullTitle: "Lahore Legal Templates & Drafts | Rehmat Law Associates",
    description:
      "Download 18 free English & Urdu legal templates, contracts & Pakistani court petitions by Rehmat Law Associates Lahore. Book an advocate review online.",
    path: "/downloads",
    firmName: firmConfig.firmName,
    siteUrl: firmConfig.siteUrl,
  });

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: LEGAL_TEMPLATES.length };
    for (const item of LEGAL_TEMPLATES) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LEGAL_TEMPLATES.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.en.title.toLowerCase().includes(q) ||
        item.en.subtitle.toLowerCase().includes(q) ||
        item.en.summary.toLowerCase().includes(q) ||
        item.en.governingLaw.toLowerCase().includes(q) ||
        item.ur.title.toLowerCase().includes(q) ||
        item.ur.subtitle.toLowerCase().includes(q) ||
        item.ur.summary.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory]);

  function getCardLanguage(templateId: string): TemplateLanguage {
    return cardLanguages[templateId] ?? defaultLang;
  }

  function setSingleCardLanguage(templateId: string, lang: TemplateLanguage) {
    setCardLanguages((prev) => ({ ...prev, [templateId]: lang }));
  }

  function handleGlobalLanguageChange(lang: TemplateLanguage) {
    setDefaultLang(lang);
    setCardLanguages({});
  }

  function handleDownloadWord(
    template: LegalTemplateItem,
    language: TemplateLanguage
  ) {
    downloadTemplateAsWord(template, language, firmConfig);
    toast.success(
      `${template.en.title} (${language === "ur" ? "Urdu" : "English"}) Word file downloaded.`
    );
    setPreviewState(null);
    setPostDownloadState({ template, language, actionType: "doc" });
  }

  function handlePrintPdf(
    template: LegalTemplateItem,
    language: TemplateLanguage
  ) {
    printTemplateAsPdf(template, language, firmConfig);
    setPreviewState(null);
    setPostDownloadState({ template, language, actionType: "pdf" });
  }

  return (
    <>
      <JsonLd
        id="ld-breadcrumb"
        data={buildBreadcrumbJsonLd(firmConfig.siteUrl, [
          { name: "Home", path: "/" },
          { name: "Legal Templates & Downloads", path: "/downloads" },
        ])}
      />
      <JsonLd id="ld-faq" data={buildFaqPageJsonLd(DOWNLOADS_FAQS)} />

      <PageHeader
        kicker="Bilingual Legal Drafting Library"
        title="Legal Templates & Court Petitions"
        description="Download 18 original Pakistani & global legal drafts in both English and authentic legal Urdu (اردو) — instant preview, MS Word (.doc), and Print/PDF export."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Legal Templates & Downloads" },
        ]}
        actions={
          <Link
            to={`/contact?practiceArea=${encodeURIComponent("Legal Advisory, Drafting, Vetting & Revocation")}`}
            className="btn-gold px-4 py-2.5 text-xs"
          >
            Request Custom Draft
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {/* Search, Language Default & Category Tabs */}
      <section className="bg-ivory py-10 lg:py-14">
        <div className="container">
          <div className="rounded-sm border border-midnight/12 bg-white p-4 shadow-editorial sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Bilingual Search Bar */}
              <div className="relative flex-1">
                <label htmlFor="template-search" className="sr-only">
                  Search legal templates in English or Urdu
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate"
                  aria-hidden="true"
                />
                <input
                  id="template-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search drafts in English or Urdu (e.g., NDA, Rent, 489-F, Bail, کرایہ نامہ, اقرار نامہ, ضمانت)..."
                  className="form-input py-2.5 pl-10 pr-9 text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear template search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-mutedslate hover:bg-ivory hover:text-midnight"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Global Bilingual View Toggle */}
              <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-mutedslate">
                  <Languages
                    className="h-4 w-4 text-champagne"
                    aria-hidden="true"
                  />
                  Default Format:
                </span>
                <div
                  role="group"
                  aria-label="Switch all templates language"
                  className="inline-flex rounded-sm border border-midnight/15 bg-ivory p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => handleGlobalLanguageChange("en")}
                    className={cn(
                      "rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      defaultLang === "en"
                        ? "bg-midnight text-champagne"
                        : "text-midnight/75 hover:text-midnight"
                    )}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGlobalLanguageChange("ur")}
                    className={cn(
                      "rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      defaultLang === "ur"
                        ? "bg-midnight text-champagne"
                        : "text-midnight/75 hover:text-midnight"
                    )}
                  >
                    اردو (Urdu)
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div
              className="mt-4 flex flex-wrap gap-2 border-t border-midnight/10 pt-4"
              role="tablist"
              aria-label="Legal template categories"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "rounded-sm border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  selectedCategory === "all"
                    ? "border-midnight bg-midnight text-champagne shadow-sm"
                    : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
                )}
              >
                All Drafts ({categoryCounts.all})
              </button>

              {LEGAL_TEMPLATE_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      "rounded-sm border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      isSelected
                        ? "border-midnight bg-midnight text-champagne shadow-sm"
                        : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
                    )}
                  >
                    {cat.shortLabel} ({categoryCounts[cat.id] ?? 0})
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-mutedslate">
              <p className="font-data">
                Showing{" "}
                <strong className="text-midnight">
                  {filteredTemplates.length}
                </strong>{" "}
                of{" "}
                <strong className="text-midnight">
                  {LEGAL_TEMPLATES.length}
                </strong>{" "}
                bilingual English + Urdu legal templates
              </p>
              {(searchQuery || selectedCategory !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="text-xs font-semibold uppercase tracking-wider text-midnight hover:text-champagne"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Templates Grid */}
          {filteredTemplates.length === 0 ? (
            <div className="surface-card mt-8 flex flex-col items-center justify-center px-6 py-14 text-center">
              <FileText
                className="mb-3 h-8 w-8 text-champagne"
                aria-hidden="true"
              />
              <h2 className="font-serif text-xl font-medium text-midnight">
                No Matching Legal Templates Found
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-mutedslate">
                Try another English or Urdu legal keyword, or contact our Lahore
                chambers to have a bespoke draft prepared for your matter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
                className="btn-navy mt-5 px-5 py-2.5 text-xs"
              >
                Show All 18 Drafts
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((template) => {
                const activeLang = getCardLanguage(template.id);
                const isRtl = activeLang === "ur";
                const activeDraft = template[activeLang];
                const categoryMeta = LEGAL_TEMPLATE_CATEGORIES.find(
                  (c) => c.id === template.category
                );

                return (
                  <article
                    key={template.id}
                    className="surface-card flex h-full flex-col overflow-hidden border-t-2 border-t-champagne/75"
                  >
                    {/* Card Top Metadata & Per-Card Bilingual Switcher */}
                    <div className="flex items-center justify-between gap-2 border-b border-midnight/10 bg-ivory/75 px-5 py-3">
                      <span className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-midnight/80">
                        {categoryMeta?.shortLabel ?? template.category}
                      </span>

                      <div
                        role="group"
                        aria-label={`Select language for ${template.en.title}`}
                        className="inline-flex shrink-0 rounded-sm border border-midnight/15 bg-white p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSingleCardLanguage(template.id, "en")
                          }
                          className={cn(
                            "rounded-sm px-2 py-0.5 text-[10.5px] font-semibold transition-colors",
                            activeLang === "en"
                              ? "bg-midnight text-champagne"
                              : "text-mutedslate hover:text-midnight"
                          )}
                        >
                          English
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSingleCardLanguage(template.id, "ur")
                          }
                          className={cn(
                            "rounded-sm px-2 py-0.5 text-[10.5px] font-semibold transition-colors",
                            activeLang === "ur"
                              ? "bg-midnight text-champagne"
                              : "text-mutedslate hover:text-midnight"
                          )}
                        >
                          اردو
                        </button>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-data text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                            {template.code} &bull; EN + اردو
                          </span>
                        </div>

                        <h2
                          dir={isRtl ? "rtl" : "ltr"}
                          lang={isRtl ? "ur" : "en"}
                          className={cn(
                            "text-midnight",
                            isRtl
                              ? "font-urdu text-[17px] font-semibold leading-[2.15]"
                              : "font-serif text-[17px] font-semibold leading-snug"
                          )}
                        >
                          {activeDraft.title}
                        </h2>

                        {/* Secondary Language Reference Subtitle */}
                        <p
                          dir={isRtl ? "ltr" : "rtl"}
                          lang={isRtl ? "en" : "ur"}
                          className={cn(
                            "mt-1 text-xs text-champagne/95",
                            isRtl
                              ? "font-sans font-medium"
                              : "font-urdu text-[13px] leading-[1.95]"
                          )}
                        >
                          {isRtl ? template.en.title : template.ur.title}
                        </p>

                        <p
                          dir={isRtl ? "rtl" : "ltr"}
                          lang={isRtl ? "ur" : "en"}
                          className={cn(
                            "mt-2.5 text-mutedslate",
                            isRtl
                              ? "font-urdu text-[13.5px] leading-[2.1]"
                              : "text-xs leading-relaxed"
                          )}
                        >
                          {activeDraft.summary}
                        </p>

                        <p className="mt-3 rounded-sm border border-midnight/8 bg-ivory/65 px-2.5 py-1.5 text-[10.5px] text-midnight/75">
                          <strong className="font-semibold text-midnight">
                            Law:
                          </strong>{" "}
                          {template.en.governingLaw}
                        </p>
                      </div>

                      {/* Card Action Buttons */}
                      <div className="mt-5 space-y-2 border-t border-midnight/10 pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewState({ template, language: activeLang })
                          }
                          className="btn-outline-navy w-full justify-center px-3 py-2 text-[11px]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Preview Draft ({isRtl ? "اردو" : "English"})
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadWord(template, activeLang)
                            }
                            className="btn-navy justify-center px-3 py-2 text-[10.5px]"
                          >
                            <FileDown
                              className="h-3.5 w-3.5 shrink-0 text-champagne"
                              aria-hidden="true"
                            />
                            Word (.doc)
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handlePrintPdf(template, activeLang)
                            }
                            className="inline-flex items-center justify-center gap-1.5 rounded-sm border border-champagne/55 bg-champagne/10 px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-midnight transition-colors hover:border-champagne hover:bg-champagne hover:text-midnight"
                          >
                            <Printer
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            Print / PDF
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Custom Legal Drafting & Consultation Banner */}
          <div className="mt-12 rounded-sm border border-champagne/30 bg-midnight p-6 text-ivory shadow-editorial sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="editorial-kicker mb-2">
                  Lahore Drafting &amp; Attestation Counsel
                </p>
                <h2 className="font-serif text-2xl font-medium text-ivory sm:text-3xl">
                  Need a Draft Tailored, Vetted, or Filed in Court?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ivory/75">
                  Every commercial deal, property transfer, and court petition
                  carries unique statutory and evidentiary nuances. Our Senior
                  Partners and High Court advocates in Lahore customize, vet,
                  notarize, and file legal documents with full procedural
                  precision.
                </p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link
                  to={`/contact?practiceArea=${encodeURIComponent("Legal Advisory, Drafting, Vetting & Revocation")}`}
                  className="btn-gold whitespace-nowrap px-6 py-3.5"
                >
                  Schedule Consultation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Visible FAQ Section (Synchronized with FAQPage JSON-LD) */}
          <section
            aria-labelledby="downloads-faq-heading"
            className="mt-12 rounded-sm border border-midnight/12 bg-white p-6 shadow-editorial sm:p-8"
          >
            <div className="mb-6 border-b border-midnight/10 pb-4">
              <p className="editorial-kicker mb-1.5">Legal Drafting Guidance</p>
              <h2
                id="downloads-faq-heading"
                className="font-serif text-xl font-medium text-midnight sm:text-2xl"
              >
                Frequently Asked Questions About Pakistani Legal Drafts
              </h2>
            </div>

            <div className="divide-y divide-midnight/10">
              {DOWNLOADS_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.question} className="py-3.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-1 text-left font-serif text-base font-medium text-midnight transition-colors hover:text-navy"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-champagne transition-transform duration-200",
                          isOpen && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 pr-6 text-sm leading-relaxed text-mutedslate">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Mandatory Bilingual Legal Disclaimer */}
          <div className="mt-8 rounded-sm border border-amber-300/70 bg-amber-50/80 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-900"
                aria-hidden="true"
              />
              <div className="space-y-3 text-xs text-midnight/90 sm:text-[13px]">
                <p className="flex items-center gap-2 font-semibold uppercase tracking-[0.14em] text-amber-950">
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  Mandatory Legal Notice &amp; Disclaimer
                </p>
                <p className="leading-relaxed">{LEGAL_DISCLAIMER_EN}</p>
                <p
                  dir="rtl"
                  lang="ur"
                  className="font-urdu border-t border-amber-300/60 pt-2.5 text-[14px] leading-[2.15] text-midnight"
                >
                  {LEGAL_DISCLAIMER_UR}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bilingual Draft Preview Modal */}
      <TemplatePreviewModal
        template={previewState?.template ?? null}
        language={previewState?.language ?? defaultLang}
        firmConfig={firmConfig}
        onChangeLanguage={(lang) =>
          setPreviewState((prev) => (prev ? { ...prev, language: lang } : null))
        }
        onDownloadWord={handleDownloadWord}
        onPrintPdf={handlePrintPdf}
        onClose={() => setPreviewState(null)}
      />

      {/* Non-Intrusive Post-Download Lawyer Customization Consultation CTA */}
      <PostDownloadConsultModal
        open={Boolean(postDownloadState)}
        template={postDownloadState?.template ?? null}
        language={postDownloadState?.language ?? defaultLang}
        actionType={postDownloadState?.actionType ?? "doc"}
        firmConfig={firmConfig}
        onClose={() => setPostDownloadState(null)}
      />
    </>
  );
}
