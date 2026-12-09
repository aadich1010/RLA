import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  Lock,
  Scale,
  UserCheck,
  SearchCheck,
  Landmark,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MotionReveal } from "@/components/ui/MotionReveal";
import { PracticeAreaCard } from "@/components/services/PracticeAreaCard";
import { CaseCard } from "@/components/cases/CaseCard";
import { VideoCard } from "@/components/videos/VideoCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { PRACTICE_AREAS } from "@/config/practice-areas";
import { REPRESENTATION_FORUMS } from "@/config/site";
import {
  getFeaturedCases,
  getLatestLegalVideos,
  getPublicFirmConfig,
} from "@/lib/data/public";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicFirmConfig();
  return buildPageMetadata({
    title: "Advocates & Corporate Legal Consultants in Lahore",
    description: config.seoDefaultDescription,
    path: "/",
    config,
  });
}

const DISTINCTION_PILLARS = [
  {
    icon: Compass,
    title: "Strategic Legal Thinking",
    description:
      "Every brief is evaluated beyond immediate procedural steps to anticipate appellate exposure, commercial consequences, and long-term positioning.",
  },
  {
    icon: BookOpen,
    title: "Thorough Legal Research",
    description:
      "Pleadings and opinions are anchored in statutory text, superior court jurisprudence, and methodical evidentiary analysis.",
  },
  {
    icon: Eye,
    title: "Transparent Communication",
    description:
      "Clients receive candid risk assessments, realistic procedural timelines, and clear updates at every stage of a matter.",
  },
  {
    icon: UserCheck,
    title: "Personalized Representation",
    description:
      "Matters are handled with direct partner and counsel attention tailored to each corporate entity, family, or individual.",
  },
  {
    icon: Lock,
    title: "Uncompromising Discretion",
    description:
      "Strict confidentiality governs every consultation, document review, boardroom advisory session, and courtroom filing.",
  },
  {
    icon: Scale,
    title: "Client-Focused Solutions",
    description:
      "Whether resolving disputes through negotiated settlements or vigorous courtroom advocacy, strategy remains aligned with client objectives.",
  },
];

export default async function HomePage() {
  const [featuredCases, latestVideos] = await Promise.all([
    getFeaturedCases(3),
    getLatestLegalVideos(3),
  ]);

  return (
    <>
      {/* 1. HERO SECTION */}
      <HeroSection />

      {/* 2. TRUST & CREDIBILITY STRIP (REPRESENTATION FORUMS) */}
      <section
        aria-label="Key Representation Forums"
        className="border-y border-champagne/25 bg-navy py-10 text-ivory"
      >
        <div className="container">
          <div className="mb-6 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              Areas of Legal Representation &amp; Advisory Forums
            </p>
            <p className="text-xs text-ivory/55">
              Forum representation aligned with verified advocate enrollment
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {REPRESENTATION_FORUMS.map((forum) => (
              <div
                key={forum.name}
                className="flex flex-col justify-between rounded-sm border border-white/10 bg-midnight/60 px-5 py-4 transition-colors hover:border-champagne/40"
              >
                <div className="flex items-center gap-2.5">
                  <Landmark
                    className="h-4 w-4 shrink-0 text-champagne"
                    aria-hidden="true"
                  />
                  <p className="font-serif text-sm font-semibold text-ivory">
                    {forum.name}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ivory/65">
                  {forum.subtitle}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ABOUT THE FIRM */}
      <section className="bg-ivory py-24 lg:py-28">
        <div className="container">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <MotionReveal className="lg:col-span-6">
              <SectionHeading
                kicker="The Firm"
                title="Institutional Counsel Rooted in Integrity and Precision"
                description="Rehmat Law Associates is a Lahore-based legal practice dedicated to disciplined advocacy, thoughtful corporate advisory, and principled representation across Pakistan's judicial and regulatory forums."
              />

              <div className="mt-7 space-y-4 text-sm leading-relaxed text-mutedslate sm:text-base">
                <p>
                  Our philosophy centers on a client-first mandate: understanding
                  not only the statutory dimensions of a dispute or transaction,
                  but also the commercial, reputational, and personal stakes
                  behind every instruction.
                </p>
                <p>
                  Guided by professional ethics, strict confidentiality, and
                  rigorous courtroom preparation, we cultivate enduring
                  relationships with businesses, institutional stakeholders,
                  families, and overseas Pakistanis requiring dependable counsel
                  in Lahore.
                </p>
              </div>

              <div className="mt-8 grid gap-4 border-y border-midnight/10 py-6 sm:grid-cols-2">
                <div>
                  <p className="font-serif text-base font-semibold text-midnight">
                    Client-First Counsel
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-mutedslate">
                    Candid opinions, structured strategy, and clear procedural
                    accountability from intake through resolution.
                  </p>
                </div>
                <div>
                  <p className="font-serif text-base font-semibold text-midnight">
                    Ethical Discretion
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-mutedslate">
                    Safeguarding client privilege and institutional privacy in
                    high-stakes litigation and advisory mandates.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link href="/about" className="btn-navy">
                  Explore Firm Profile
                  <ArrowRight className="h-4 w-4 text-champagne" />
                </Link>
                <Link href="/services" className="btn-outline-navy">
                  View Practice Scope
                </Link>
              </div>
            </MotionReveal>

            <MotionReveal delay={0.12} className="lg:col-span-6">
              <div className="relative">
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-midnight/15 bg-midnight shadow-editorial-lg">
                  <Image
                    src="/images/hero-chambers.jpg"
                    alt="Legal reference volumes and executive chambers at Rehmat Law Associates in Lahore"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-right"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight/85 via-midnight/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-7 text-ivory">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                      Lahore, Pakistan
                    </p>
                    <p className="mt-2 font-serif text-xl font-medium leading-snug text-ivory">
                      &ldquo;Principled advocacy demands preparation, discretion,
                      and steadfast fidelity to the rule of law.&rdquo;
                    </p>
                  </div>
                </div>
                {/* Refined gold corner framing accent */}
                <div
                  className="pointer-events-none absolute -bottom-3 -right-3 -z-10 h-full w-full rounded-sm border border-champagne/40"
                  aria-hidden="true"
                />
              </div>
            </MotionReveal>
          </div>
        </div>
      </section>

      {/* 4. PRACTICE AREAS */}
      <section className="border-t border-midnight/10 bg-white py-24 lg:py-28">
        <div className="container">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              kicker="Practice Areas"
              title="Comprehensive Legal Representation Across Eight Core Domains"
              description="From corporate structuring and taxation disputes to constitutional petitions and complex litigation, each practice area is supported by focused research and disciplined advocacy."
            />
            <Link
              href="/services"
              className="btn-outline-navy shrink-0 self-start lg:self-end"
            >
              Full Practice Directory
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PRACTICE_AREAS.map((area, index) => (
              <MotionReveal key={area.slug} delay={Math.min(index * 0.04, 0.24)}>
                <PracticeAreaCard area={area} index={index} />
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="bg-midnight py-24 text-ivory lg:py-28">
        <div className="container">
          <SectionHeading
            kicker="Our Standards"
            title="Why Clients Entrust Critical Matters to Rehmat Law Associates"
            description="We measure our standing by the rigor of our preparation, the clarity of our advice, and the integrity of our representation."
            theme="dark"
          />

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {DISTINCTION_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <MotionReveal key={pillar.title} delay={idx * 0.05}>
                  <div className="surface-card-dark flex h-full flex-col p-7 hover:border-champagne/45">
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-sm border border-champagne/40 bg-midnight text-champagne">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-xl font-medium text-ivory">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-ivory/70">
                      {pillar.description}
                    </p>
                  </div>
                </MotionReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. PREVIOUS CASES PREVIEW (LIVE FROM SUPABASE) */}
      <section className="border-b border-midnight/10 bg-ivory py-24 lg:py-28">
        <div className="container">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              kicker="Case-Law & Judgments"
              title="Selected Published Matters & Precedents"
              description="Explore curated case summaries and published judgment records maintained by our chambers in our digital legal repository."
            />
            <Link
              href="/cases"
              className="btn-outline-navy shrink-0 self-start lg:self-end"
            >
              Browse Case Archive
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12">
            {featuredCases.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featuredCases.map((item) => (
                  <CaseCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Case-Law Archive Ready for Publication"
                description="Published judgments and verified case briefs managed through the Rehmat Law Associates Admin CMS will appear here automatically."
                action={
                  <Link href="/cases" className="btn-outline-navy">
                    View Case Directory
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </section>

      {/* 7. LEGAL INSIGHTS & VIDEOS (LIVE FROM SUPABASE) */}
      <section className="bg-white py-24 lg:py-28">
        <div className="container">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              kicker="Legal Insights"
              title="Briefings, Commentary & Legal Education"
              description="Concise video briefings addressing statutory updates, corporate governance, property law, and procedural rights in Pakistan."
            />
            <Link
              href="/videos"
              className="btn-outline-navy shrink-0 self-start lg:self-end"
            >
              Explore Video Library
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12">
            {latestVideos.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {latestVideos.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Legal Media Library Ready"
                description="Published YouTube legal briefings and statutory analyses added through the Admin CMS will appear here automatically."
                action={
                  <Link href="/videos" className="btn-outline-navy">
                    Visit Media Library
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </section>

      {/* 8. CONFIDENTIAL CONSULTATION CTA */}
      <section className="relative overflow-hidden border-t border-champagne/30 bg-midnight py-24 text-ivory">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, #C5A059 0%, transparent 45%), radial-gradient(circle at 80% 30%, #C5A059 0%, transparent 40%)",
          }}
          aria-hidden="true"
        />
        <div className="container relative z-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="editorial-kicker justify-center mb-4">
              Confidential Consultation
            </p>
            <h2 className="font-serif text-3xl font-medium leading-tight text-ivory sm:text-4xl lg:text-5xl">
              Discuss Your Legal Matter in Complete Confidence
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ivory/75">
              Whether you require representation before the Lahore High Court,
              corporate advisory for your enterprise, or strategic guidance on a
              sensitive civil, property, or tax matter, our chambers stand ready
              to assist.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/contact" className="btn-gold px-8 py-4">
                Schedule Confidential Consultation
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/track-case" className="btn-outline-light px-7 py-4">
                <SearchCheck className="h-4 w-4 text-champagne" />
                Client Case Tracker
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
