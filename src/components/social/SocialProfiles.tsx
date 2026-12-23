import type { ComponentType, SVGProps } from "react";
import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import type { ResolvedFirmConfig } from "@/types";
import { normalizeExternalUrl } from "@/lib/utils/sanitize";
import { cn } from "@/lib/utils/cn";

export type SocialPlatformId =
  | "linkedin"
  | "youtube"
  | "facebook"
  | "x"
  | "instagram"
  | "tiktok";

type SvgIconComponent = ComponentType<SVGProps<SVGSVGElement>>;

export function LinkedInIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

export function YouTubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
    </svg>
  );
}

export function XSocialIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

export function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export interface ResolvedSocialProfile {
  id: SocialPlatformId;
  label: string;
  shortLabel: string;
  href: string | null;
  isLinked: boolean;
  badgeClass: string;
  footerHoverClass: string;
  Icon: SvgIconComponent;
}

export function resolveSocialProfiles(
  config: Pick<
    ResolvedFirmConfig,
    | "firmName"
    | "facebookUrl"
    | "youtubeChannelUrl"
    | "linkedinUrl"
    | "xUrl"
    | "instagramUrl"
    | "tiktokUrl"
  >
): ResolvedSocialProfile[] {
  const facebookHref = normalizeExternalUrl(config.facebookUrl) || null;
  const youtubeHref = normalizeExternalUrl(config.youtubeChannelUrl) || null;
  const linkedinHref = normalizeExternalUrl(config.linkedinUrl) || null;
  const xHref = normalizeExternalUrl(config.xUrl) || null;
  const instagramHref = normalizeExternalUrl(config.instagramUrl) || null;
  const tiktokHref = normalizeExternalUrl(config.tiktokUrl) || null;

  return [
    {
      id: "facebook",
      label: "Facebook",
      shortLabel: "Facebook",
      href: facebookHref,
      isLinked: Boolean(facebookHref),
      badgeClass: "bg-[#1877F2]",
      footerHoverClass: "hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white",
      Icon: FacebookIcon,
    },
    {
      id: "youtube",
      label: "YouTube",
      shortLabel: "YouTube",
      href: youtubeHref,
      isLinked: Boolean(youtubeHref),
      badgeClass: "bg-[#FF0000]",
      footerHoverClass: "hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white",
      Icon: YouTubeIcon,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      shortLabel: "LinkedIn",
      href: linkedinHref,
      isLinked: Boolean(linkedinHref),
      badgeClass: "bg-[#0A66C2]",
      footerHoverClass: "hover:border-[#0A66C2] hover:bg-[#0A66C2] hover:text-white",
      Icon: LinkedInIcon,
    },
    {
      id: "x",
      label: "X (Twitter)",
      shortLabel: "X",
      href: xHref,
      isLinked: Boolean(xHref),
      badgeClass: "bg-[#0A1128]",
      footerHoverClass: "hover:border-champagne hover:bg-black hover:text-white",
      Icon: XSocialIcon,
    },
    {
      id: "instagram",
      label: "Instagram",
      shortLabel: "Instagram",
      href: instagramHref,
      isLinked: Boolean(instagramHref),
      badgeClass: "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
      footerHoverClass: "hover:border-[#DD2A7B] hover:bg-[#DD2A7B] hover:text-white",
      Icon: InstagramIcon,
    },
    {
      id: "tiktok",
      label: "TikTok",
      shortLabel: "TikTok",
      href: tiktokHref,
      isLinked: Boolean(tiktokHref),
      badgeClass: "bg-[#111827]",
      footerHoverClass: "hover:border-[#25F4EE] hover:bg-[#111827] hover:text-white",
      Icon: TikTokIcon,
    },
  ];
}

interface HomeSocialSectionProps {
  config: ResolvedFirmConfig;
}

export function HomeSocialSection({ config }: HomeSocialSectionProps) {
  const profiles = resolveSocialProfiles(config);

  return (
    <section
      id="social-profiles-section"
      aria-labelledby="social-profiles-heading"
      className="relative overflow-hidden border-t border-midnight/10 bg-ivory py-12 lg:py-14"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 20%, rgba(197, 160, 89, 0.14) 0%, transparent 45%), radial-gradient(circle at 85% 80%, rgba(10, 17, 40, 0.06) 0%, transparent 45%)",
        }}
        aria-hidden="true"
      />

      <div className="container relative z-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="editorial-kicker mb-2 justify-center">
            Official Social Channels
          </p>
          <h2
            id="social-profiles-heading"
            className="font-serif text-xl font-medium tracking-tight text-midnight sm:text-2xl"
          >
            Connect With {config.firmName}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-mutedslate sm:text-sm">
            Follow our official social profiles for legal awareness briefings,
            court updates, and chambers announcements.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
          {profiles.map((profile) => {
            const Icon = profile.Icon;

            if (profile.isLinked && profile.href) {
              return (
                <a
                  key={profile.id}
                  href={profile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow ${config.firmName} on ${profile.label}`}
                  title={`Open ${config.firmName} on ${profile.label}`}
                  className="group inline-flex items-center gap-2.5 rounded-sm border border-midnight/15 bg-white py-2 pl-2.5 pr-3.5 shadow-editorial transition-all duration-200 hover:-translate-y-0.5 hover:border-champagne hover:shadow-editorial-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 sm:gap-3 sm:py-2.5 sm:pl-3 sm:pr-4"
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-white shadow-sm transition-transform duration-200 group-hover:scale-105",
                      profile.badgeClass
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="text-xs font-semibold tracking-[0.03em] text-midnight transition-colors group-hover:text-navy sm:text-[13px]">
                    {profile.shortLabel}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-champagne transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              );
            }

            return (
              <button
                key={profile.id}
                type="button"
                onClick={() =>
                  toast.info(
                    `Our official ${profile.label} profile will be linked shortly.`
                  )
                }
                aria-label={`${profile.label} (Official link coming soon)`}
                title={`${profile.label} — Official link coming soon`}
                className="group inline-flex items-center gap-2.5 rounded-sm border border-midnight/10 bg-white/80 py-2 pl-2.5 pr-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-champagne/60 hover:bg-white hover:shadow-editorial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 sm:gap-3 sm:py-2.5 sm:pl-3 sm:pr-4"
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-white opacity-80 shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:opacity-100",
                    profile.badgeClass
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-xs font-semibold tracking-[0.03em] text-midnight/80 transition-colors group-hover:text-midnight sm:text-[13px]">
                  {profile.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface FooterSocialIconsProps {
  config: ResolvedFirmConfig;
}

export function FooterSocialIcons({ config }: FooterSocialIconsProps) {
  const linkedProfiles = resolveSocialProfiles(config).filter(
    (profile) => profile.isLinked && profile.href
  );

  if (linkedProfiles.length === 0) {
    return null;
  }

  return (
    <div
      className="mt-3.5 flex flex-wrap items-center gap-2"
      aria-label="Official Social Media Links"
    >
      {linkedProfiles.map((profile) => {
        const Icon = profile.Icon;
        return (
          <a
            key={profile.id}
            href={profile.href!}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Follow ${config.firmName} on ${profile.label}`}
            title={profile.label}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-navy/80 text-ivory/80 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne focus-visible:ring-offset-2 focus-visible:ring-offset-midnight",
              profile.footerHoverClass
            )}
          >
            <Icon className="h-4 w-4" />
          </a>
        );
      })}
    </div>
  );
}
