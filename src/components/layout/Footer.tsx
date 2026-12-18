import { Link } from "react-router-dom";
import { Scale, Phone, Mail, MapPin, Clock, Smartphone } from "lucide-react";
import { PUBLIC_NAV_ITEMS } from "@/config/site";
import { PRACTICE_AREAS } from "@/config/practice-areas";
import { usePwaInstall } from "@/contexts/PwaInstallContext";
import { buildTelUrl } from "@/lib/utils/format";
import type { ResolvedFirmConfig } from "@/types";

interface FooterProps {
  config: ResolvedFirmConfig;
}

export function Footer({ config }: FooterProps) {
  const currentYear = new Date().getFullYear();
  const telHref = buildTelUrl(config.phone);
  const { isInstalled, promptInstall } = usePwaInstall();

  return (
    <footer className="border-t border-champagne/25 bg-midnight text-ivory">
      <div className="container py-8 lg:py-9">
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          {/* Brand Column */}
          <div className="lg:col-span-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy text-champagne">
                <Scale className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <span className="block font-serif text-sm font-semibold uppercase tracking-[0.12em] text-ivory">
                  {config.firmName}
                </span>
                <span className="block text-[9px] uppercase tracking-[0.18em] text-champagne">
                  Lahore, Pakistan
                </span>
              </div>
            </Link>

            <p className="mt-2.5 text-xs leading-relaxed text-ivory/70">
              {config.tagline} Strategic litigation, constitutional advocacy,
              and corporate counsel across Pakistan.
            </p>

            {(config.linkedinUrl ||
              config.youtubeChannelUrl ||
              config.facebookUrl ||
              config.xUrl) && (
              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                {config.linkedinUrl && (
                  <a
                    href={config.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm border border-white/15 px-2.5 py-1 text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
                  >
                    LinkedIn
                  </a>
                )}
                {config.youtubeChannelUrl && (
                  <a
                    href={config.youtubeChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm border border-white/15 px-2.5 py-1 text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
                  >
                    YouTube
                  </a>
                )}
                {config.facebookUrl && (
                  <a
                    href={config.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm border border-white/15 px-2.5 py-1 text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
                  >
                    Facebook
                  </a>
                )}
                {config.xUrl && (
                  <a
                    href={config.xUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm border border-white/15 px-2.5 py-1 text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
                  >
                    X
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Navigation Column (Balanced 2-Column Grid) */}
          <div className="lg:col-span-3">
            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
              Firm Directory
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="text-ivory/70 transition-colors hover:text-champagne"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Practice Areas Column (Balanced 2-Column Grid) */}
          <div className="lg:col-span-3">
            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
              Practice Areas
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {PRACTICE_AREAS.slice(0, 8).map((area) => (
                <li key={area.slug}>
                  <Link
                    to={`/services#${area.slug}`}
                    className="text-ivory/70 transition-colors hover:text-champagne"
                  >
                    {area.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Chambers Contact Column */}
          <div className="lg:col-span-3">
            <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
              Chambers &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-ivory/75">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
                <span>{config.officeAddress}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
                <span>{config.officeHours}</span>
              </li>
              {config.phone && (
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-champagne" />
                  {telHref ? (
                    <a
                      href={telHref}
                      className="font-data transition-colors hover:text-champagne"
                    >
                      {config.phone}
                    </a>
                  ) : (
                    <span className="font-data">{config.phone}</span>
                  )}
                </li>
              )}
              {config.email && (
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-champagne" />
                  <a
                    href={`mailto:${config.email}`}
                    className="transition-colors hover:text-champagne"
                  >
                    {config.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Copyright & Install App Action */}
        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="flex flex-col items-center justify-between gap-3 text-center text-xs text-ivory/55 sm:flex-row">
            <p>
              &copy; {currentYear} {config.firmName}. All rights reserved.
            </p>
            {!isInstalled && (
              <button
                type="button"
                data-rla-editor-ui="true"
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/40 bg-champagne/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-champagne transition-colors hover:border-champagne hover:bg-champagne/20"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Install App on Mobile
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
