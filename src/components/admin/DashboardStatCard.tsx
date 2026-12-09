import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface DashboardStatCardProps {
  label: string;
  value: number;
  helper?: string;
  icon: ReactNode;
  href?: string;
  accent?: "default" | "gold";
}

export function DashboardStatCard({
  label,
  value,
  helper,
  icon,
  href,
  accent = "default",
}: DashboardStatCardProps) {
  const card = (
    <div
      className={cn(
        "surface-card flex flex-col justify-between p-5 transition-all hover:border-champagne/50",
        accent === "gold" && "border-champagne/40 bg-midnight text-ivory"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.14em]",
            accent === "gold" ? "text-champagne" : "text-mutedslate"
          )}
        >
          {label}
        </p>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border",
            accent === "gold"
              ? "border-champagne/40 bg-navy text-champagne"
              : "border-midnight/10 bg-ivory text-midnight"
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <p
          className={cn(
            "font-data text-3xl font-bold tracking-tight",
            accent === "gold" ? "text-ivory" : "text-midnight"
          )}
        >
          {value.toLocaleString()}
        </p>
        {helper && (
          <p
            className={cn(
              "mt-1 text-xs",
              accent === "gold" ? "text-ivory/65" : "text-mutedslate"
            )}
          >
            {helper}
          </p>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne">
        {card}
      </Link>
    );
  }

  return card;
}
