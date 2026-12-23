import type { ReactNode } from "react";
import { Scale } from "lucide-react";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";

interface PageHeaderProps {
  kicker?: string;
  title: string;
  description: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}

export function PageHeader({
  kicker,
  title,
  description,
  breadcrumbs,
  actions,
}: PageHeaderProps) {
  return (
    <section
      data-pwa-page-header="true"
      className="relative overflow-hidden border-b border-champagne/35 bg-midnight pb-3.5 pt-[80px] sm:pb-4"
    >
      {/* Subtle architectural chambers backdrop with deep midnight editorial scrim */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src="/images/hero-chambers.jpg"
          alt=""
          width={1376}
          height={768}
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.18]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/90 to-navy/80" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-champagne/60 to-transparent" />
      </div>

      <div className="container relative z-10">
        {/* Compact single-line meta bar: Breadcrumbs + Section Kicker */}
        {(breadcrumbs?.length || kicker) && (
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            {breadcrumbs && breadcrumbs.length > 0 && (
              <Breadcrumbs items={breadcrumbs} theme="dark" className="mb-0" />
            )}
            {breadcrumbs?.length && kicker && (
              <span className="text-champagne/40" aria-hidden="true">
                |
              </span>
            )}
            {kicker && (
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-champagne">
                {kicker}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="max-w-4xl border-l-2 border-champagne pl-3.5">
            <h1 className="font-serif text-xl font-medium leading-tight tracking-tight text-ivory sm:text-2xl">
              {title}
            </h1>
            <p className="mt-1 max-w-3xl text-xs leading-snug text-ivory/75 sm:text-[13px]">
              {description}
            </p>
          </div>

          {actions ? (
            <div className="shrink-0">{actions}</div>
          ) : (
            <div
              className="hidden shrink-0 items-center gap-2.5 rounded-sm border border-champagne/25 bg-midnight/70 px-3.5 py-1.5 backdrop-blur-sm lg:flex"
              aria-hidden="true"
            >
              <Scale className="h-3.5 w-3.5 text-champagne" />
              <div className="border-l border-white/15 pl-2.5 leading-tight">
                <p className="font-serif text-[11px] font-medium tracking-wider text-ivory">
                  Rehmat Law Associates
                </p>
                <p className="text-[9px] uppercase tracking-[0.18em] text-champagne/85">
                  Lahore &bull; Pakistan
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
