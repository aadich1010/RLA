import type { ReactNode } from "react";
import Image from "next/image";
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
    <section className="relative overflow-hidden border-b border-champagne/35 bg-midnight pb-6 pt-[86px] sm:pb-7 sm:pt-[90px]">
      {/* Subtle architectural chambers backdrop with deep midnight editorial scrim */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <Image
          src="/images/hero-chambers.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center opacity-[0.18]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/92 to-navy/80" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-champagne/60 to-transparent" />
      </div>

      <div className="container relative z-10">
        {/* Compact single-line meta bar: Breadcrumbs + Section Kicker */}
        {(breadcrumbs?.length || kicker) && (
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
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

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-3xl border-l-2 border-champagne pl-4">
            <h1 className="font-serif text-2xl font-medium leading-tight tracking-tight text-ivory sm:text-[1.9rem]">
              {title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ivory/75">
              {description}
            </p>
          </div>

          {actions ? (
            <div className="shrink-0">{actions}</div>
          ) : (
            <div
              className="hidden shrink-0 items-center gap-3 rounded-sm border border-champagne/25 bg-midnight/70 px-4 py-2 backdrop-blur-sm lg:flex"
              aria-hidden="true"
            >
              <Scale className="h-4 w-4 text-champagne" />
              <div className="border-l border-white/15 pl-3 leading-tight">
                <p className="font-serif text-xs font-medium tracking-wider text-ivory">
                  Rehmat Law Associates
                </p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-champagne/85">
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
