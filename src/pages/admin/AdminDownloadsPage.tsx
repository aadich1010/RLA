import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Languages,
  Printer,
  Search,
  X,
} from "lucide-react";
import { TemplatePreviewModal } from "@/components/downloads/TemplatePreviewModal";
import {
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
import { cn } from "@/lib/utils/cn";

export function AdminDownloadsPage() {
  const { firmConfig } = useSiteConfig();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | LegalTemplateCategoryId
  >("all");
  const [defaultLang, setDefaultLang] = useState<TemplateLanguage>("en");
  const [cardLanguages, setCardLanguages] = useState<
    Record<string, TemplateLanguage>
  >({});
  const [previewState, setPreviewState] = useState<{
    template: LegalTemplateItem;
    language: TemplateLanguage;
  } | null>(null);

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
    lang: TemplateLanguage
  ) {
    downloadTemplateAsWord(template, lang, firmConfig);
    toast.success(
      `${lang === "ur" ? "Urdu" : "English"} Word draft (.doc) downloaded.`
    );
  }

  function handlePrintPdf(
    template: LegalTemplateItem,
    lang: TemplateLanguage
  ) {
    printTemplateAsPdf(template, lang, firmConfig);
  }

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="flex flex-col justify-between gap-4 rounded-sm border border-midnight/10 bg-white p-5 shadow-editorial sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
            Chambers Drafting Library
          </p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-midnight">
            Bilingual Legal Drafts &amp; Court Petitions ({LEGAL_TEMPLATES.length})
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-mutedslate">
            Search, preview, export editable Word (.doc), or print PDF drafts in
            both English and authentic Pakistani Urdu (اردو) directly from
            Counsel Portal.
          </p>
        </div>

        <Link
          to="/downloads"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-sm border border-midnight/20 bg-ivory px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-champagne"
        >
          <span>Open Public Page</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Search & Global Language Switcher */}
      <div className="rounded-sm border border-midnight/10 bg-white p-4 shadow-editorial">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate"
              aria-hidden="true"
            />
            <input
              type="search"
              dir="auto"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search drafts in English or Urdu (e.g., NDA, Bail, 489-F, کرایہ نامہ, اقرار نامہ)..."
              aria-label="Search legal drafts"
              className="form-input py-2.5 pl-10 pr-10 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-sm p-1 text-mutedslate hover:bg-midnight/5 hover:text-midnight"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mutedslate">
              <Languages className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
              View All:
            </span>
            <div className="inline-flex rounded-sm border border-midnight/15 bg-ivory p-0.5">
              <button
                type="button"
                onClick={() => handleGlobalLanguageChange("en")}
                className={cn(
                  "rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors",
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
                  "rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors",
                  defaultLang === "ur"
                    ? "bg-midnight text-champagne"
                    : "text-midnight/75 hover:text-midnight"
                )}
              >
                اردو
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-2 border-t border-midnight/10 pt-3.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors",
              selectedCategory === "all"
                ? "border-midnight bg-midnight text-champagne"
                : "border-midnight/15 bg-ivory/70 text-midnight/80 hover:border-champagne hover:bg-white"
            )}
          >
            All ({categoryCounts.all ?? 0})
          </button>
          {LEGAL_TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors",
                selectedCategory === cat.id
                  ? "border-midnight bg-midnight text-champagne"
                  : "border-midnight/15 bg-ivory/70 text-midnight/80 hover:border-champagne hover:bg-white"
              )}
            >
              {cat.shortLabel} ({categoryCounts[cat.id] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="rounded-sm border border-midnight/10 bg-white p-10 text-center">
          <FileText
            className="mx-auto h-8 w-8 text-champagne"
            aria-hidden="true"
          />
          <p className="mt-3 font-serif text-lg font-medium text-midnight">
            No Matching Drafts Found
          </p>
          <p className="mt-1 text-xs text-mutedslate">
            Try clearing your search keyword or switching the category filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((template) => {
            const activeLang = getCardLanguage(template.id);
            const activeDraft = activeLang === "ur" ? template.ur : template.en;

            return (
              <article
                key={template.id}
                className="flex flex-col justify-between rounded-sm border border-midnight/10 border-t-2 border-t-champagne/70 bg-white p-4 shadow-editorial transition-all hover:border-champagne"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-sm bg-midnight/5 px-2 py-0.5 font-data text-[10px] font-semibold tracking-wider text-midnight/80">
                      {template.code}
                    </span>

                    <div className="inline-flex rounded-sm border border-midnight/15 bg-ivory p-0.5 text-[10.5px]">
                      <button
                        type="button"
                        onClick={() => setSingleCardLanguage(template.id, "en")}
                        className={cn(
                          "rounded-sm px-2 py-0.5 font-semibold transition-colors",
                          activeLang === "en"
                            ? "bg-midnight text-champagne"
                            : "text-midnight/70 hover:text-midnight"
                        )}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => setSingleCardLanguage(template.id, "ur")}
                        className={cn(
                          "rounded-sm px-2 py-0.5 font-semibold transition-colors",
                          activeLang === "ur"
                            ? "bg-midnight text-champagne"
                            : "text-midnight/70 hover:text-midnight"
                        )}
                      >
                        اردو
                      </button>
                    </div>
                  </div>

                  <h3
                    dir={activeLang === "ur" ? "rtl" : "ltr"}
                    className={cn(
                      "mt-3 font-semibold text-midnight",
                      activeLang === "ur"
                        ? "font-urdu text-base leading-[2]"
                        : "font-serif text-[15px] leading-snug"
                    )}
                  >
                    {activeDraft.title}
                  </h3>

                  <p
                    dir={activeLang === "ur" ? "rtl" : "ltr"}
                    className={cn(
                      "mt-1.5 text-xs text-mutedslate",
                      activeLang === "ur"
                        ? "font-urdu text-[12.5px] leading-[1.95]"
                        : "line-clamp-2 leading-relaxed"
                    )}
                  >
                    {activeDraft.summary}
                  </p>

                  <p className="mt-2.5 text-[10.5px] font-medium text-midnight/65">
                    {activeDraft.governingLaw}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-midnight/10 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewState({ template, language: activeLang })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-midnight/20 bg-ivory px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-midnight transition-colors hover:border-champagne hover:bg-midnight hover:text-champagne"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadWord(template, activeLang)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm bg-midnight px-2.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-champagne transition-colors hover:bg-navy"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    .DOC
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintPdf(template, activeLang)}
                    title="Print / Save PDF"
                    aria-label={`Print ${activeDraft.title} as PDF`}
                    className="inline-flex items-center justify-center rounded-sm border border-midnight/20 bg-white px-2.5 py-2 text-midnight transition-colors hover:border-champagne hover:bg-ivory"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Bilingual Preview Modal */}
      {previewState && (
        <TemplatePreviewModal
          template={previewState.template}
          language={previewState.language}
          firmConfig={firmConfig}
          onChangeLanguage={(lang) =>
            setPreviewState((prev) => (prev ? { ...prev, language: lang } : null))
          }
          onDownloadWord={(tpl, lang) => handleDownloadWord(tpl, lang)}
          onPrintPdf={(tpl, lang) => handlePrintPdf(tpl, lang)}
          onClose={() => setPreviewState(null)}
        />
      )}
    </div>
  );
}
