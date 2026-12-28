import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  Scale,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { AnimatedHeroStage } from "./AnimatedHeroStage";

export function HeroSection() {
  return (
    <section
      aria-label="Rehmat Law Associates Hero"
      data-pwa-hero-stage="true"
      className="relative w-full bg-midnight pt-[68px]"
    >
      {/* 1. FULL-BLEED PARTNERS & LAHORE HIGH COURT HERO WITH INTEGRATED LOWER-TABLE EDITORIAL OVERLAY */}
      <div className="relative mx-auto w-full max-w-[1920px] overflow-hidden bg-midnight">
        {/* Photographic Stage (Pixel-Locked WebGL Cinemagraph: Flag & Courtyard Palms) */}
        <div className="relative w-full lg:h-[calc(100svh-148px)] lg:min-h-[560px] lg:max-h-[900px] 2xl:min-h-[680px]">
          <AnimatedHeroStage
            imageSrc="/images/hero-partners-uhd.jpg?v=5.6"
            maskSrc="/images/hero-motion-mask.png"
            alt="Rehmat Law Associates Legal Partners in Chambers overlooking Lahore High Court"
            width={2560}
            height={1428}
            className="block h-auto w-full object-cover object-[50%_64%] lg:h-full"
          />

          {/* Mobile & Tablet Seamless Bottom Blend into Midnight Canvas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-midnight via-midnight/60 to-transparent lg:hidden"
          />

          {/* Desktop Atmospheric Lower-Table Scrim — Leaves Partners, Hands & Lahore High Court Untouched */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[46%] lg:block xl:h-[44%]"
            style={{
              background:
                "linear-gradient(to top, rgba(10, 17, 40, 0.98) 0%, rgba(10, 17, 40, 0.90) 30%, rgba(10, 17, 40, 0.68) 58%, rgba(10, 17, 40, 0.24) 82%, rgba(10, 17, 40, 0) 100%)",
            }}
          />
        </div>

        {/* Executive Statement & Primary Actions — Seamlessly Positioned Across Lower Mahogany Table on Desktop */}
        <div className="relative z-10 bg-midnight pb-10 pt-3 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-transparent lg:pb-6 lg:pt-0 xl:pb-7 2xl:pb-10">
          <div className="container">
            <div className="grid items-end gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Editorial Headline & Counsel Statement */}
              <div className="lg:col-span-8">
                <p className="editorial-kicker mb-2 text-[10px] sm:text-[11px]">
                  Lahore &bull; Advocates &amp; Corporate Legal Consultants
                </p>

                <h1 className="font-serif text-[1.75rem] font-medium leading-[1.12] tracking-tight text-ivory sm:text-[2.15rem] lg:text-[2.15rem] lg:[text-shadow:0_2px_18px_rgba(6,10,24,0.75)] xl:text-[2.4rem] 2xl:text-[2.65rem]">
                  Strategic Legal Counsel.{" "}
                  <span className="block text-champagne">
                    Unwavering Commitment to Justice.
                  </span>
                </h1>

                <p className="mt-2.5 max-w-[44rem] text-[13.5px] leading-[1.58] text-ivory/85 sm:text-sm lg:text-[0.875rem] lg:[text-shadow:0_1px_12px_rgba(6,10,24,0.8)] xl:text-[0.9375rem]">
                  Delivering trusted legal representation, strategic advisory,
                  and professional counsel across Pakistan&apos;s evolving legal
                  landscape — serving clients in Lahore across the Lahore High
                  Court, the Supreme Court of Pakistan, and corporate and
                  commercial advisory forums.
                </p>
              </div>

              {/* Direct Conversion CTAs */}
              <div className="lg:col-span-4 lg:pr-14 2xl:pr-0">
                <div className="flex flex-col gap-2.5 sm:flex-row lg:ml-auto lg:w-full lg:max-w-[260px] lg:flex-col xl:max-w-[280px] 2xl:max-w-[295px]">
                  <Link
                    to="/contact"
                    className="btn-gold w-full justify-center px-6 py-3.5 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.65)]"
                  >
                    Book a Consultation
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/track-case"
                    className="btn-outline-light w-full justify-center border-ivory/35 bg-midnight/50 px-6 py-3.5 backdrop-blur-sm hover:border-champagne hover:bg-midnight/75"
                  >
                    <SearchCheck className="h-4 w-4 text-champagne" />
                    Track Your Case
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. REFINED INSTITUTIONAL PILLARS BAR */}
      <div className="border-y border-white/10 border-b-champagne/30 bg-midnight text-ivory">
        <div className="container py-5">
          <div className="grid gap-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/10">
            <div className="sm:pr-7">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
                <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Appellate &amp; Writ Advocacy
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ivory/75 sm:text-[13px]">
                Lahore High Court &amp; Supreme Court of Pakistan representation
              </p>
            </div>
            <div className="sm:px-7">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
                <Briefcase
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                Corporate &amp; Commercial
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ivory/75 sm:text-[13px]">
                Transactions, SECP governance, taxation, and regulatory counsel
              </p>
            </div>
            <div className="sm:pl-7">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                Client Discretion
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ivory/75 sm:text-[13px]">
                Strict confidentiality, thorough research, and clear counsel
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
