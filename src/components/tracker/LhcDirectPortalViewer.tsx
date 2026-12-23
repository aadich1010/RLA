import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import {
  LHC_BENCH_OPTIONS,
  LHC_LIST_TABS,
  buildLhcDirectResultUrl,
  forumCodeToLhcBench,
  getLhcListTab,
  parseLhcDirectQuery,
  type LhcBenchCode,
  type LhcListKey,
} from "@/lib/utils/lhc-portal";

interface LhcDirectPortalViewerProps {
  courtCode: string;
  courtName: string;
  query: string;
  fallbackYear?: string;
  compact?: boolean;
  onAddManually?: () => void;
  onDismiss?: () => void;
}

export function LhcDirectPortalViewer({
  courtCode,
  courtName,
  query,
  fallbackYear,
  compact = false,
  onAddManually,
  onDismiss,
}: LhcDirectPortalViewerProps) {
  const defaultBench = forumCodeToLhcBench(courtCode);
  const [activeTab, setActiveTab] = useState<LhcListKey>("last_hearing");
  const [selectedBench, setSelectedBench] = useState<LhcBenchCode>(defaultBench);
  const [reloadCounter, setReloadCounter] = useState(0);
  const [frameLoading, setFrameLoading] = useState(true);

  useEffect(() => {
    setSelectedBench(forumCodeToLhcBench(courtCode));
    setActiveTab("last_hearing");
    setFrameLoading(true);
    setReloadCounter((c) => c + 1);
  }, [courtCode, query, fallbackYear]);

  const parsedQuery = useMemo(
    () => parseLhcDirectQuery(query, fallbackYear),
    [query, fallbackYear]
  );

  const activeTabDef = useMemo(() => getLhcListTab(activeTab), [activeTab]);

  const activeResultUrl = useMemo(
    () => buildLhcDirectResultUrl(activeTab, query, selectedBench, fallbackYear),
    [activeTab, query, selectedBench, fallbackYear]
  );

  const showBenchSwitcher =
    courtCode === "LHC" && activeTabDef.supportsBenchFilter;

  function handleSelectTab(nextTab: LhcListKey) {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setFrameLoading(true);
  }

  function handleSelectBench(nextBench: LhcBenchCode) {
    if (nextBench === selectedBench) return;
    setSelectedBench(nextBench);
    setFrameLoading(true);
  }

  function handleRefresh() {
    setFrameLoading(true);
    setReloadCounter((c) => c + 1);
  }

  return (
    <section
      aria-label="Live Official Lahore High Court Portal Result"
      className="surface-card overflow-hidden border-emerald-800/20"
    >
      {/* Branded Navy Header */}
      <div
        className={
          compact
            ? "border-b border-champagne/25 bg-midnight px-5 py-4 text-ivory"
            : "border-b border-champagne/25 bg-midnight px-6 py-5 text-ivory sm:px-8"
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
              {courtName} &bull; Live Official Portal Feed
            </p>
            <h3
              className={
                compact
                  ? "mt-1 font-serif text-lg font-medium text-ivory"
                  : "mt-1.5 font-serif text-2xl font-normal text-ivory"
              }
            >
              {parsedQuery.isPartySearch
                ? `Party Search: ${parsedQuery.searchToken}`
                : `Case No. ${parsedQuery.searchToken}`}
            </h3>
            <p className="mt-1 text-xs text-ivory/75">
              Connected directly to{" "}
              <span className="font-data text-champagne">data.lhc.gov.pk</span>{" "}
              via your browser to bypass overseas hosting IP restrictions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Direct Live Feed
            </span>

            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-sm border border-white/20 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-ivory/90 transition-colors hover:border-champagne hover:text-champagne"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${frameLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <a
              href={activeResultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/40 bg-champagne/15 px-3 py-1.5 text-[11px] font-semibold text-champagne transition-colors hover:bg-champagne/25"
            >
              Open Full Result
              <ExternalLink className="h-3 w-3" />
            </a>

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close live LHC portal viewer"
                className="rounded-sm p-1.5 text-ivory/70 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5-Source LHC Tab Bar */}
      <div className="border-b border-midnight/10 bg-ivory/80 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Lahore High Court portal lists"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LHC_LIST_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.key)}
                className={
                  isActive
                    ? "rounded-sm bg-midnight px-3.5 py-2 text-xs font-semibold text-ivory shadow-sm"
                    : "rounded-sm border border-midnight/15 bg-white px-3.5 py-2 text-xs font-medium text-midnight/80 transition-colors hover:border-champagne hover:text-midnight"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Optional Bench Selector for Principal Seat Last Hearing & Diary Objections */}
        {showBenchSwitcher && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-midnight/10 pt-2.5 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[10px] text-mutedslate">
              Bench:
            </span>
            {LHC_BENCH_OPTIONS.map((opt) => {
              const active = opt.code === selectedBench;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleSelectBench(opt.code)}
                  className={
                    active
                      ? "rounded-sm border border-champagne bg-champagne/20 px-2.5 py-1 text-[11px] font-semibold text-midnight"
                      : "rounded-sm border border-midnight/10 bg-white px-2.5 py-1 text-[11px] font-medium text-mutedslate hover:border-midnight/30 hover:text-midnight"
                  }
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Exact-Match Guidance Strip (LHC's own server returns substring matches in direct iframe mode) */}
      {!parsedQuery.isPartySearch && (
        <div className="border-b border-amber-800/15 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-950 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="leading-relaxed">
              <strong className="font-semibold">Exact Target:</strong>{" "}
              <code className="rounded-sm bg-amber-900/10 px-1.5 py-0.5 font-data font-semibold text-midnight">
                {parsedQuery.searchToken}
              </code>{" "}
              — LHC&apos;s own portal returns similar numbers containing{" "}
              <span className="font-data font-medium">{parsedQuery.searchToken}</span>{" "}
              (e.g., 6{parsedQuery.searchToken}) in direct browser view. For strict
              single-case exact filtering &amp; 12-hour caching, keep the Pakistan
              Chambers Sync Worker running or configure a Pakistan relay.
            </p>
          </div>
        </div>
      )}

      {/* Sandboxed Live LHC Result Table Frame */}
      <div className="relative bg-white">
        {frameLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-white/90 px-4 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-champagne" />
            <p className="text-xs font-medium text-midnight">
              Fetching live {activeTabDef.label} from Lahore High Court...
            </p>
          </div>
        )}

        <iframe
          key={`${activeResultUrl}::${reloadCounter}`}
          src={activeResultUrl}
          title={`Lahore High Court ${activeTabDef.label} for ${parsedQuery.searchToken}`}
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          onLoad={() => setFrameLoading(false)}
          className={
            compact
              ? "h-[340px] w-full border-0 bg-white"
              : "h-[420px] w-full border-0 bg-white"
          }
        />
      </div>

      {/* Footer Guidance & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-midnight/10 bg-ivory/60 px-5 py-3.5 text-xs text-mutedslate sm:px-6">
        <p className="flex items-center gap-1.5 leading-relaxed">
          <Globe className="h-3.5 w-3.5 shrink-0 text-champagne" />
          <span>
            Showing live official output from{" "}
            <strong className="text-midnight">data.lhc.gov.pk</strong>. Check{" "}
            <strong className="text-midnight">Regular / Urgent / Supplementary</strong>{" "}
            tabs above for upcoming hearing dates.
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={activeTabDef.portalPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline-navy px-3.5 py-2 text-[11px]"
          >
            Official LHC Portal
            <ExternalLink className="h-3 w-3" />
          </a>

          {onAddManually ? (
            <button
              type="button"
              onClick={onAddManually}
              className="btn-navy px-3.5 py-2 text-[11px]"
            >
              <Plus className="h-3.5 w-3.5 text-champagne" />
              Save to Tracked Registry
            </button>
          ) : (
            <Link to="/contact" className="btn-navy px-3.5 py-2 text-[11px]">
              Contact Chambers Clerk
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
