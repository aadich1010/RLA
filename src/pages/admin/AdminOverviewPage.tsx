import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Inbox,
  Clock,
  Briefcase,
  SearchCheck,
  Video,
  ArrowRight,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { fetchAdminDashboard } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { DashboardStatCard } from "@/components/admin/DashboardStatCard";
import { InquiryActivityChart } from "@/components/admin/InquiryActivityChart";
import { SkeletonBlock, TableSkeleton } from "@/components/ui/LoadingSkeleton";
import { formatDateTime } from "@/lib/utils/format";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import type { DashboardMetrics } from "@/types";

export function AdminOverviewPage() {
  const { dataRevision } = useAdminAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  usePageMeta({ title: "Chambers Dashboard", noIndex: true });

  const loadMetrics = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchAdminDashboard();
      setMetrics(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard metrics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics, dataRevision]);

  if (loading && !metrics) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="surface-card space-y-3 p-5">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-8 w-16" />
            </div>
          ))}
        </div>
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="surface-card flex flex-col items-center justify-center gap-4 p-10 text-center">
        <AlertCircle className="h-8 w-8 text-red-800" />
        <p className="text-sm font-medium text-midnight">{error}</p>
        <button
          type="button"
          onClick={() => void loadMetrics()}
          className="btn-navy px-5 py-2.5 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-champagne" />
          Retry Loading
        </button>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="space-y-8">
      {/* Header Strip */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
          Chambers Command Center
        </p>
        <p className="mt-1 text-sm text-mutedslate">
          Real-time operational metrics from the chambers database across client
          inquiries, RLA cases, tracked matters, and legal media.
        </p>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        <DashboardStatCard
          label="Total Inquiries"
          value={metrics.totalInquiries}
          helper="All client requests"
          icon={<Inbox className="h-4 w-4" />}
          href="/admin/inquiries"
        />
        <DashboardStatCard
          label="Pending Inquiries"
          value={metrics.pendingInquiries}
          helper="Awaiting counsel response"
          icon={<Clock className="h-4 w-4" />}
          href="/admin/inquiries?status=pending"
          accent="gold"
        />
        <DashboardStatCard
          label="RLA Cases"
          value={metrics.totalRlaCases}
          helper="Manually added RLA docket"
          icon={<Briefcase className="h-4 w-4" />}
          href="/admin/rla-cases"
        />
        <DashboardStatCard
          label="Active Tracked Cases"
          value={metrics.activeTrackedCases}
          helper="Court tracker registry"
          icon={<SearchCheck className="h-4 w-4" />}
          href="/admin/tracker"
        />
        <DashboardStatCard
          label="Published Videos"
          value={metrics.publishedVideos}
          helper="Legal insights library"
          icon={<Video className="h-4 w-4" />}
          href="/admin/videos"
        />
      </div>

      {/* Recharts 14-Day Inquiry Volume */}
      <InquiryActivityChart data={metrics.inquiryTrend} />

      {/* Two-Column Activity Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Inquiries */}
        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-midnight/10 px-6 py-4">
            <h2 className="font-serif text-lg font-medium text-midnight">
              Recent Consultation Inquiries
            </h2>
            <Link
              to="/admin/inquiries"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-champagne hover:text-midnight"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {metrics.recentInquiries.length > 0 ? (
            <ul className="divide-y divide-midnight/10">
              {metrics.recentInquiries.map((inq) => (
                <li
                  key={inq.id}
                  className="flex items-center justify-between gap-4 px-6 py-4 transition-all duration-150 hover:bg-champagne/10 hover:shadow-[inset_3px_0_0_0_#C5A059]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-midnight">
                      {inq.full_name}
                    </p>
                    <p className="truncate text-xs text-mutedslate">
                      {inq.practice_area || "General Inquiry"} &bull;{" "}
                      <span className="font-data">{inq.phone}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-sm border border-midnight/15 bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
                      {inq.status}
                    </span>
                    <p className="mt-1 font-data text-[11px] text-mutedslate">
                      {formatDateTime(inq.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-6 py-12 text-center text-sm text-mutedslate">
              No consultation inquiries received yet.
            </div>
          )}
        </div>

        {/* Recently Updated Tracked Cases */}
        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-midnight/10 px-6 py-4">
            <h2 className="font-serif text-lg font-medium text-midnight">
              Recently Updated Tracked Cases
            </h2>
            <Link
              to="/admin/tracker"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-champagne hover:text-midnight"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {metrics.recentTrackedCases.length > 0 ? (
            <ul className="divide-y divide-midnight/10">
              {metrics.recentTrackedCases.map((tc) => (
                <li
                  key={tc.id}
                  className="flex items-center justify-between gap-4 px-6 py-4 transition-all duration-150 hover:bg-champagne/10 hover:shadow-[inset_3px_0_0_0_#C5A059]"
                >
                  <div className="min-w-0">
                    <p className="font-data text-sm font-semibold text-midnight">
                      {tc.case_number} / {tc.case_year}
                    </p>
                    <p className="truncate text-xs text-mutedslate">
                      {tc.court_name} &bull;{" "}
                      {tc.case_title ||
                        tc.petitioner_vs_respondent ||
                        "Tracked Matter"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-sm border border-champagne/40 bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
                      {tc.source_type === "court_portal"
                        ? "Portal Sync"
                        : "Manual Clerk"}
                    </span>
                    <p className="mt-1 font-data text-[11px] text-mutedslate">
                      Next: {tc.next_hearing_date || "TBD"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-6 py-12 text-center text-sm text-mutedslate">
              No tracked cases registered yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
