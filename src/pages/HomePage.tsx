import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  FileCheck2,
  FilePenLine,
  Gavel,
  Home,
  Landmark,
  MapPinned,
  Receipt,
  Scale,
  SearchCheck,
  Shield,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { AILegalWarRoom } from "@/components/chamber/AILegalWarRoom";
import { DigitalChamberToolsSection } from "@/components/chamber/DigitalChamberToolsSection";
import { VideoGallerySection } from "@/components/videos/VideoGallerySection";
import { HomeSocialSection } from "@/components/social/SocialProfiles";
import { AndroidAppBanner } from "@/components/pwa/AndroidAppBanner";
import { PRACTICE_AREAS } from "@/config/practice-areas";
import { REPRESENTATION_FORUMS } from "@/config/site";
import {
  FEATURED_GALLERY_VIDEOS,
  type GalleryVideoItem,
} from "@/config/videos";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { getYouTubeThumbnailUrl, isValidYouTubeId } from "@/lib/youtube";
import { usePageMeta } from "@/lib/seo/usePageMeta";

const FORUM_ICONS = [Landmark, Scale, Gavel, Receipt, Building2] as const;

const PRACTICE_ICON_MAP = {
  Building2,
  Landmark,
  Scale,
  Shield,
  Users,
  Receipt,
  FileCheck2,
  Briefcase,
  Home,
  MapPinned,
  UserCog,
  FilePenLine,
} as const;

export function HomePage() {
  const { firmConfig, latestVideos } = useSiteConfig();

  usePageMeta({
    fullTitle: "Rehmat Law Associates | Corporate & Civil Lawyers Lahore",
    description:
      "Trusted advocates & corporate legal consultants in Lahore. High Court writs, civil, property, family & tax law. Book a confidential consultation today.",
    path: "/",
    firmName: firmConfig.firmName,
    siteUrl: firmConfig.siteUrl,
  });

  const galleryVideos: GalleryVideoItem[] =
    latestVideos.length > 0
      ? latestVideos.map((video) => {
          const validYtId = isValidYouTubeId(video.youtube_video_id)
            ? video.youtube_video_id
            : null;
          return {
            id: video.id,
            title: video.title?.trim() || "Legal Insight Video",
            speaker: video.category?.trim() || "REHMAT LAW ASSOCIATES",
            youtubeVideoId: validYtId,
            videoUrl: video.video_url ?? null,
            thumbnailUrl: validYtId
              ? getYouTubeThumbnailUrl(validYtId, "hqdefault")
              : undefined,
          };
        })
      : FEATURED_GALLERY_VIDEOS;

  return (
    <>
      {/* 1. HERO SECTION */}
      <HeroSection />

      {/* 2. REPRESENTATION FORUMS */}
      <section
        aria-label="Key Representation Forums"
        className="border-b border-midnight/10 bg-white py-12 text-midnight lg:py-14"
      >
        <div className="container">
          <div className="mb-7 flex flex-col items-start justify-between gap-3 border-b border-midnight/10 pb-4 lg:flex-row lg:items-end">
            <div>
              <p className="editorial-kicker mb-2">
                Judicial &amp; Regulatory Standing
              </p>
              <h2 className="font-serif text-xl font-medium tracking-tight text-midnight sm:text-2xl">
                Areas of Legal Representation &amp; Advisory Forums
              </h2>
            </div>
            <p className="inline-flex items-center gap-2 text-xs text-mutedslate">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-champagne"
                aria-hidden="true"
              />
              <span>
                Forum representation aligned with verified advocate enrollment
              </span>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {REPRESENTATION_FORUMS.map((forum, index) => {
              const ForumIcon = FORUM_ICONS[index] ?? Landmark;
              const indexLabel = String(index + 1).padStart(2, "0");

              return (
                <article
                  key={forum.name}
                  className="group relative flex h-full flex-col rounded-sm border border-midnight/10 border-t-2 border-t-champagne/60 bg-ivory/60 p-5 shadow-editorial transition-all duration-300 hover:-translate-y-0.5 hover:border-champagne/45 hover:border-t-champagne hover:bg-white hover:shadow-editorial-lg"
                >
                  <div className="mb-3.5 flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne shadow-[0_2px_8px_-2px_rgba(10,17,40,0.3)] transition-colors duration-300 group-hover:border-imperial group-hover:bg-navy group-hover:text-imperial">
                      <ForumIcon
                        className="h-4 w-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="font-data text-[11px] font-semibold tracking-[0.16em] text-mutedslate/55 transition-colors duration-300 group-hover:text-champagne">
                      {indexLabel}
                    </span>
                  </div>

                  <h3 className="font-serif text-[15px] font-semibold leading-snug text-midnight transition-colors group-hover:text-navy">
                    {forum.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-mutedslate">
                    {forum.subtitle}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. CONFIDENTIAL CONSULTATION BANNER */}
      <section className="relative overflow-hidden border-y border-champagne/25 bg-midnight py-12 text-ivory lg:py-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, #C5A059 0%, transparent 45%), radial-gradient(circle at 80% 30%, #C5A059 0%, transparent 40%)",
          }}
          aria-hidden="true"
        />
        <div className="container relative z-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="editorial-kicker mb-2">
                Confidential Consultation
              </p>
              <h2 className="font-serif text-2xl font-medium leading-tight text-ivory sm:text-3xl">
                Discuss Your Legal Matter in Complete Confidence
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ivory/75 sm:text-[15px]">
                Speak directly with our chambers in Lahore for High Court
                advocacy, corporate advisory, or sensitive litigation matters.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                to="/contact"
                className="btn-gold whitespace-nowrap px-6 py-3.5"
              >
                Schedule Consultation
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/track-case"
                className="btn-outline-light whitespace-nowrap px-6 py-3.5"
              >
                <SearchCheck className="h-4 w-4 text-champagne" />
                Track Your Case
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CORE PRACTICE AREAS (COMPACT EXECUTIVE DIRECTORY) */}
      <section
        aria-label="Practice Areas"
        className="border-b border-midnight/10 bg-ivory py-14 lg:py-16"
      >
        <div className="container">
          <div className="mb-8 flex flex-col items-start justify-between gap-3 border-b border-midnight/10 pb-4 sm:flex-row sm:items-end">
            <div>
              <p className="editorial-kicker mb-2">Practice Areas</p>
              <h2 className="font-serif text-xl font-medium tracking-tight text-midnight sm:text-2xl">
                Core Legal Services &amp; Practice Domains
              </h2>
            </div>
            <Link
              to="/services"
              className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-mutedslate transition-colors duration-200 hover:text-champagne sm:text-[13px]"
            >
              <span>Full Practice Directory</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRACTICE_AREAS.map((area) => {
              const Icon = PRACTICE_ICON_MAP[area.iconName];
              return (
                <Link
                  key={area.slug}
                  to={`/services#${area.slug}`}
                  className="group surface-card flex h-full items-start gap-3.5 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-champagne/60 hover:shadow-editorial-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne sm:p-5"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne shadow-[0_2px_8px_-2px_rgba(10,17,40,0.3)] transition-colors duration-200 group-hover:border-imperial group-hover:bg-navy group-hover:text-imperial">
                    <Icon
                      className="h-4 w-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-[15px] font-semibold leading-snug text-midnight transition-colors group-hover:text-navy">
                        {area.shortTitle}
                      </h3>
                      <ArrowUpRight
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mutedslate/50 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-champagne"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-mutedslate">
                      {area.summary}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. FLAGSHIP AI LEGAL WAR-ROOM & CASE READINESS SIMULATOR */}
      <AILegalWarRoom />

      {/* 6. INSTANT LEGAL NOTICE GENERATOR & PAKISTAN BARE ACTS DIGITAL LIBRARY */}
      <DigitalChamberToolsSection />

      {/* 7. RESPONSIVE 3-COLUMN VIDEO GALLERY SECTION (#videos-section) */}
      <VideoGallerySection videos={galleryVideos} viewAllHref="/videos" />

      {/* 6. OFFICIAL SOCIAL MEDIA CHANNELS (AUTO-LINKED FROM SITE SETTINGS) */}
      <HomeSocialSection config={firmConfig} />

      {/* 7. OFFICIAL ANDROID APK & MOBILE APP DOWNLOAD BANNER */}
      <AndroidAppBanner firmName={firmConfig.firmName} />
    </>
  );
}
