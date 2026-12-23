import { useState } from "react";
import { BookOpen, FileSignature } from "lucide-react";
import { AILegalNoticeGenerator } from "./AILegalNoticeGenerator";
import { BareActsLibrary } from "./BareActsLibrary";
import { cn } from "@/lib/utils/cn";

type ToolTab = "notice" | "bare-acts";

export function DigitalChamberToolsSection({
  defaultTab = "notice",
}: {
  defaultTab?: ToolTab;
}) {
  const [activeTab, setActiveTab] = useState<ToolTab>(defaultTab);

  return (
    <section
      id="digital-chamber-tools"
      data-rla-editor-ui="true"
      aria-labelledby="digital-chamber-tools-heading"
      className="border-b border-midnight/10 bg-[#FAF8F5] py-14 lg:py-16"
    >
      <div className="container">
        {/* Section Heading + Luxury Tab Switcher */}
        <div className="mb-8 flex flex-col items-start justify-between gap-5 border-b border-midnight/10 pb-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="editorial-kicker mb-2">
              Free Client Legal-Tech Tools &bull; Pakistan Law
            </p>
            <h2
              id="digital-chamber-tools-heading"
              className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-3xl"
            >
              Instant Legal Notice Drafts &amp; Pakistan Bare Acts Library
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-mutedslate">
              Preview formal Pakistani statutory legal notices or search 24
              high-frequency PPC, CrPC, CPC, Constitutional, and Family/Corporate
              provisions in English and Urdu.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Digital Chamber Free Tools"
            className="inline-flex w-full rounded-sm border border-midnight/15 bg-white p-1 shadow-editorial sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "notice"}
              onClick={() => setActiveTab("notice")}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] transition-all sm:flex-initial",
                activeTab === "notice"
                  ? "bg-midnight text-champagne shadow-sm"
                  : "text-midnight/75 hover:text-midnight"
              )}
            >
              <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Legal Notice Generator</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "bare-acts"}
              onClick={() => setActiveTab("bare-acts")}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] transition-all sm:flex-initial",
                activeTab === "bare-acts"
                  ? "bg-midnight text-champagne shadow-sm"
                  : "text-midnight/75 hover:text-midnight"
              )}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bare Acts Library (24)</span>
            </button>
          </div>
        </div>

        <div key={activeTab} className="animate-chamber-enter">
          {activeTab === "notice" ? (
            <AILegalNoticeGenerator embedded />
          ) : (
            <BareActsLibrary embedded />
          )}
        </div>
      </div>
    </section>
  );
}
