import { Link } from "react-router-dom";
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
        "group surface-card flex h-full flex-col justify-between p-4 transition-all duration-200 hover:-translate-y-1 2xl:p-5",
        accent === "gold"
          ? "border-champagne/50 bg-midnight text-ivory hover:border-imperial hover:bg-navy hover:shadow-[0_0_0_1.5px_rgba(212,175,55,0.7),0_16px_32px_-12px_rgba(197,160,89,0.4)]"
          : "hover:border-champagne hover:bg-[#FCF8EE] hover:shadow-[0_0_0_1.5px_rgba(197,160,89,0.55),0_14px_28px_-12px_rgba(197,160,89,0.32)]"
      )}
    >
      <div className="flex items-start justify-between gap-2 2xl:gap-3">
        <p
          className={cn(
            "text-[10.5px] font-semibold uppercase tracking-[0.11em] transition-colors 2xl:text-[11px] 2xl:tracking-[0.14em]",
            accent === "gold"
              ? "text-champagne group-hover:text-imperial"
              : "text-mutedslate group-hover:text-midnight"
          )}
        >
          {label}
        </p>
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border transition-all duration-200 2xl:h-9 2xl:w-9",
            accent === "gold"
              ? "border-champagne/40 bg-navy text-champagne group-hover:border-imperial group-hover:bg-champagne group-hover:text-midnight"
              : "border-midnight/10 bg-ivory text-midnight group-hover:border-champagne group-hover:bg-midnight group-hover:text-champagne"
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <p
          className={cn(
            "font-data text-3xl font-bold tracking-tight transition-colors",
            accent === "gold"
              ? "text-ivory group-hover:text-champagne"
              : "text-midnight"
          )}
        >
          {value.toLocaleString()}
        </p>
        {helper && (
          <p
            className={cn(
              "mt-1 text-xs transition-colors",
              accent === "gold"
                ? "text-ivory/65 group-hover:text-ivory/90"
                : "text-mutedslate group-hover:text-midnight/80"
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
      <Link
        to={href}
        className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
      >
        {card}
      </Link>
    );
  }

  return card;
}
