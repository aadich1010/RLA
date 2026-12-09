import Link from "next/link";
import {
  Inbox,
  Clock,
  Scale,
  SearchCheck,
  Video,
  Plus,
  ArrowRight,
  Settings,
} from "lucide-react";
import { requireAdminPage } from "@/lib/auth/admin";
import { getAdminDashboardMetrics } from "@/lib/data/admin";
import { DashboardStatCard } from "@/components/admin/DashboardStatCard";
import { InquiryActivityChart } from "@/components/admin/InquiryActivityChart";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requireAdminPage();
  const metrics = await getAdminDashboardMetrics();

  return (
    <div className="space-y-8">
      {/* Quick Actions Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
            Chambers Command Center
          </p>
          <p className="mt-1 text-sm text-mutedslate">
            Real-time operational metrics from Supabase across client inquiries,
            judgments, tracked matters, and legal media.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/cases" className="btn-navy px-4 py-2.5 text-[11px]">
            <Plus className="h-3.5 w-3.5 text-champagne" />
            Add Case
          </Link>
          <Link href="/admin/tracker" className="btn-outline-navy px-4 py-2.5 text-[11px]">
            <SearchCheck className="h-3.5 w-3.5" />
            Track Matter
          </Link>
          <Link href="/admin/videos" className="btn-outline-navy px-4 py-2.5 text-[11px]">
            <Video className="h-3.5 w-3.5" />
            Add Video
          </Link>
          <Link href="/admin/settings" className="btn-outline-navy px-4 py-2.5 text-[11px]">
            <Settings className="h-3.5 w-3.5" />
            Firm Settings
          </Link>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
          label="Published Cases"
          value={metrics.publishedCases}
          helper="Public case-law archive"
          icon={<Scale className="h-4 w-4" />}
          href="/admin/cases"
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
              href="/admin/inquiries"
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
                  className="flex items-center justify-between gap-4 px-6 py-4"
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
              href="/admin/tracker"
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
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0">
                    <p className="font-data text-sm font-semibold text-midnight">
                      {tc.case_number} / {tc.case_year}
                    </p>
                    <p className="truncate text-xs text-mutedslate">
                      {tc.court_name} &bull; {tc.case_title || tc.petitioner_vs_respondent || "Tracked Matter"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-sm border border-champagne/40 bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-midnight">
                      {tc.source_type === "court_portal" ? "Portal Sync" : "Manual Clerk"}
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
