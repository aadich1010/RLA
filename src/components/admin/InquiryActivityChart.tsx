"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

interface InquiryActivityChartProps {
  data: Array<{
    date: string;
    label: string;
    count: number;
  }>;
}

export function InquiryActivityChart({ data }: InquiryActivityChartProps) {
  return (
    <div className="surface-card p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne">
            14-Day Activity
          </p>
          <h2 className="font-serif text-xl font-medium text-midnight">
            Consultation Inquiry Volume
          </h2>
        </div>
        <span className="rounded-sm border border-midnight/10 bg-ivory px-3 py-1 font-data text-xs text-mutedslate">
          Live Supabase Metrics
        </span>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="goldInquiryFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#C5A059" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#C5A059" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#64748B", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "#E2E8F0" }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "#64748B", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0A1128",
                border: "1px solid rgba(197,160,89,0.4)",
                borderRadius: "4px",
                color: "#FAF9F6",
                fontSize: "12px",
              }}
              labelStyle={{ color: "#C5A059", fontWeight: 600 }}
            />
            <Area
              type="monotone"
              dataKey="count"
              name="Inquiries"
              stroke="#0A1128"
              strokeWidth={2}
              fill="url(#goldInquiryFill)"
              activeDot={{ r: 5, fill: "#C5A059", stroke: "#0A1128", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
