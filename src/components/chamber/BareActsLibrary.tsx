import { useMemo, useState } from "react";
import {
  BookOpen,
  MessageCircle,
  Scale,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  BARE_ACT_CATEGORIES,
  PAKISTAN_BARE_ACTS,
  type BareActCategory,
  type BareActProvision,
} from "@/data/pakistan-bare-acts";
import { cn } from "@/lib/utils/cn";

const CHAMBER_WHATSAPP_NUMBER = "923004580897";

const QUICK_SEARCH_CHIPS = [
  "489-F",
  "Stay Order",
  "Bail",
  "Article 199",
  "Khula",
  "Inheritance",
  "12(2)",
  "22-A",
] as const;

function buildSectionWhatsappUrl(item: BareActProvision): string {
  const text = [
    `*BARE ACTS CONSULTATION INQUIRY — REHMAT LAW ASSOCIATES*`,
    `Statute: ${item.actTitle}`,
    `Provision: ${item.sectionBadge} — ${item.heading}`,
    `Category: ${item.category}`,
    ``,
    `I would like to consult Senior Counsel regarding this legal provision and how it applies to my matter.`,
  ].join("\n");
  return `https://wa.me/${CHAMBER_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    text
  )}`;
}

export function BareActsLibrary({ embedded = false }: { embedded?: boolean }) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<BareActCategory>("All Laws");
  const [showAll, setShowAll] = useState(!embedded);

  const filteredProvisions = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return PAKISTAN_BARE_ACTS.filter((item) => {
      if (
        selectedCategory !== "All Laws" &&
        item.category !== selectedCategory
      ) {
        return false;
      }

      if (!normalized) return true;

      const haystack = [
        item.actTitle,
        item.sectionBadge,
        item.heading,
        item.category,
        item.forumTag,
        item.plainEnglish,
        item.romanUrdu,
        item.nastaliqUrdu,
        ...item.keywords,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }, [query, selectedCategory]);

  const visibleProvisions = useMemo(() => {
    if (showAll || query.trim().length > 0 || selectedCategory !== "All Laws") {
      return filteredProvisions;
    }
    return filteredProvisions.slice(0, 9);
  }, [filteredProvisions, query, selectedCategory, showAll]);

  const hasHiddenMore = visibleProvisions.length < filteredProvisions.length;

  return (
    <div
      id="bare-acts-library"
      data-rla-editor-ui="true"
      className={cn(!embedded && "py-14 lg:py-16")}
    >
      <div className={cn(!embedded && "container")}>
        {!embedded && (
          <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-midnight/10 pb-5 sm:flex-row sm:items-end">
            <div className="max-w-3xl">
              <p className="editorial-kicker mb-2">
                Digital Law Reference &bull; Pakistan Statutes
              </p>
              <h2 className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-3xl">
                Searchable Pakistan Bare Acts &amp; Legal Reference Library
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-mutedslate">
                Instantly search high-frequency provisions of the PPC, CrPC,
                CPC, Constitution of Pakistan (1973), Family Law, and Companies
                Act with clear English and Urdu explanations.
              </p>
            </div>
            <span className="font-urdu text-sm text-champagne">
              پاکستانی قوانین اور دفعات کی ڈیجیٹل لائبریری
            </span>
          </div>
        )}

        {/* Search & Category Filter Console */}
        <div className="mb-6 rounded-sm border border-champagne/30 bg-[#0f172a] p-4 text-ivory shadow-editorial sm:p-6">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
            {/* Search Input */}
            <div className="relative lg:col-span-7">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-champagne"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search Pakistani Bare Acts by Section, Act name, or keyword"
                placeholder='Search section, Act, or keyword (e.g., "489-F", "Stay Order", "Bail", "Article 199", "Khula")...'
                className="block w-full rounded-sm border border-champagne/35 bg-midnight/90 py-3 pl-10 pr-10 text-sm text-ivory placeholder:text-ivory/45 transition-all focus:border-imperial focus:outline-none focus:ring-2 focus:ring-champagne/30"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-ivory/60 hover:text-champagne"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Quick Search Chips */}
            <div className="flex flex-wrap items-center gap-1.5 lg:col-span-5 lg:justify-end">
              <span className="mr-1 inline-flex items-center gap-1 font-data text-[10px] font-semibold uppercase tracking-[0.14em] text-champagne/80">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Quick:
              </span>
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All Laws");
                    setQuery(chip);
                  }}
                  className={cn(
                    "rounded-sm border px-2 py-1 font-data text-[10.5px] font-medium transition-colors",
                    query.toLowerCase() === chip.toLowerCase()
                      ? "border-imperial bg-champagne text-midnight"
                      : "border-white/15 bg-white/5 text-ivory/80 hover:border-champagne/60 hover:text-champagne"
                  )}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div
            role="tablist"
            aria-label="Filter Bare Acts by Statutory Category"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4"
          >
            <div className="flex flex-wrap gap-2">
              {BARE_ACT_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                const count =
                  category === "All Laws"
                    ? PAKISTAN_BARE_ACTS.length
                    : PAKISTAN_BARE_ACTS.filter((p) => p.category === category)
                        .length;

                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold tracking-[0.03em] transition-all",
                      active
                        ? "border-imperial bg-champagne text-midnight shadow-[0_6px_16px_-6px_rgba(212,175,55,0.55)]"
                        : "border-champagne/25 bg-midnight/70 text-ivory/80 hover:border-champagne/60 hover:text-champagne"
                    )}
                  >
                    <span>{category}</span>
                    <span
                      className={cn(
                        "rounded-sm px-1.5 py-0.5 font-data text-[10px]",
                        active
                          ? "bg-midnight/15 text-midnight"
                          : "bg-white/10 text-champagne"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="font-data text-[11px] text-ivory/65">
              Showing{" "}
              <strong className="text-champagne">
                {visibleProvisions.length}
              </strong>{" "}
              of{" "}
              <strong className="text-ivory">
                {filteredProvisions.length}
              </strong>{" "}
              matching provisions
            </p>
          </div>
        </div>

        {/* Bilingual Legal Provision Cards */}
        {visibleProvisions.length > 0 ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleProvisions.map((item) => (
                <article
                  key={item.id}
                  className="group surface-card flex h-full flex-col justify-between border-t-2 border-t-champagne/70 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-t-imperial"
                >
                  <div>
                    {/* Top Row: Section Badge + Category */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/60 bg-midnight px-2.5 py-1 font-data text-[11px] font-bold tracking-[0.06em] text-champagne">
                        <Scale className="h-3 w-3" aria-hidden="true" />
                        {item.sectionBadge}
                      </span>
                      <span className="rounded-sm bg-ivory px-2 py-0.5 font-data text-[10px] font-semibold uppercase tracking-[0.08em] text-mutedslate">
                        {item.category}
                      </span>
                    </div>

                    {/* Act Title & Heading */}
                    <p className="mt-3 font-data text-[10.5px] font-semibold uppercase tracking-[0.12em] text-champagne">
                      {item.actTitle}
                    </p>
                    <h3 className="mt-1 font-serif text-[16px] font-semibold leading-snug text-midnight group-hover:text-navy">
                      {item.heading}
                    </h3>
                    <p className="mt-1 font-data text-[10.5px] text-mutedslate">
                      Forum: {item.forumTag}
                    </p>

                    {/* Plain English Explanation */}
                    <p className="mt-3 text-xs leading-relaxed text-midnight/85">
                      {item.plainEnglish}
                    </p>

                    {/* Bilingual Urdu Box (Nastaliq + Roman Urdu) */}
                    <div className="mt-3.5 rounded-sm border border-champagne/30 bg-[#FAF8F5] p-3">
                      <p className="font-urdu text-[12.5px] text-midnight">
                        {item.nastaliqUrdu}
                      </p>
                      <p className="mt-1.5 border-t border-champagne/20 pt-1.5 text-[11px] italic leading-relaxed text-mutedslate">
                        {item.romanUrdu}
                      </p>
                    </div>
                  </div>

                  {/* WhatsApp Counsel Trigger */}
                  <div className="mt-4 border-t border-midnight/10 pt-3.5">
                    <a
                      href={buildSectionWhatsappUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-midnight/20 bg-midnight px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ivory transition-all duration-200 hover:border-champagne hover:bg-navy hover:text-champagne"
                    >
                      <MessageCircle
                        className="h-3.5 w-3.5 text-champagne"
                        aria-hidden="true"
                      />
                      Consult Counsel on This Section
                    </a>
                  </div>
                </article>
              ))}
            </div>

            {hasHiddenMore && (
              <div className="mt-7 text-center">
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="btn-outline-navy px-7 py-3 text-xs"
                >
                  <BookOpen className="h-4 w-4 text-champagne" />
                  View All {filteredProvisions.length} Pakistani Bare Acts
                  Provisions
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-sm border border-midnight/12 bg-white px-6 py-12 text-center shadow-editorial">
            <BookOpen
              className="mx-auto h-8 w-8 text-champagne"
              aria-hidden="true"
            />
            <h3 className="mt-3 font-serif text-xl font-medium text-midnight">
              No Matching Statutory Provision Found
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-mutedslate">
              Try searching by section number (e.g.{" "}
              <strong className="text-midnight">489-F</strong>,{" "}
              <strong className="text-midnight">497</strong>,{" "}
              <strong className="text-midnight">199</strong>) or clear your
              category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCategory("All Laws");
              }}
              className="btn-navy mt-5 px-5 py-2.5 text-xs"
            >
              Reset Library Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
