import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  MessageCircle,
  SearchCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";

const ARCHITECT_WHATSAPP_NUMBER = "923324737436";
const ARCHITECT_DISPLAY_PHONE = "0332-4737436";

const CHAMBER_SUITE_FEATURES = [
  {
    icon: SearchCheck,
    title: "Client Case Tracking Portal",
    description:
      "Automated LHC & District court sync, hearing alerts, PDF annexure vault, and confidential client case status lookup.",
  },
  {
    icon: Smartphone,
    title: "Android & iOS PWA App",
    description:
      "Installable branded mobile application for your law firm with native app navigation, direct APK distribution, and offline polish.",
  },
  {
    icon: Cpu,
    title: "AI Legal War-Room",
    description:
      "Interactive strategy simulator, animated Scales of Justice, case readiness index, and bilingual Pakistani statutory briefs.",
  },
  {
    icon: BookOpen,
    title: "Bare Acts Library & Notice Generator",
    description:
      "High-converting lead magnets with searchable PPC/CrPC/CPC/Constitution references and instant watermarked legal notice previews.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Automation & Counsel CMS",
    description:
      "Structured WhatsApp case briefs, consultation intake pipelines, live inline website editing, and zero-code admin control.",
  },
] as const;

export function DeveloperAgencyBadge() {
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen]);

  const demoWhatsappUrl = `https://wa.me/${ARCHITECT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    [
      `Assalam-o-Alaikum Muhammad Adeel Asif,`,
      `I visited the Rehmat Law Associates Digital AI Law Chamber platform and would like to book a free demo to build a similar luxury Digital Chamber website & app for my law firm / practice.`,
    ].join("\n")
  )}`;

  return (
    <>
      {/* Sleek Dark-Glass & Metallic-Gold Footer Architect Strip */}
      <div
        data-rla-editor-ui="true"
        className="mt-4 flex flex-col items-center justify-between gap-3 rounded-sm border border-champagne/30 bg-[#0d1630]/85 px-4 py-3 text-center shadow-[0_10px_28px_-14px_rgba(0,0,0,0.7)] backdrop-blur-md sm:flex-row sm:text-left"
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
          {/* Pulsing Emerald/Gold Live Status Dot */}
          <span
            className="relative flex h-2.5 w-2.5 shrink-0"
            aria-hidden="true"
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-emerald-400 to-champagne" />
          </span>

          <p className="font-data text-[11px] leading-relaxed tracking-[0.03em] text-ivory/75 sm:text-xs">
            Architected &amp; Engineered by{" "}
            <strong className="font-semibold text-ivory">
              Muhammad Adeel Asif
            </strong>{" "}
            <span className="text-champagne">&bull;</span>{" "}
            <span className="text-champagne/95">
              AI Legal-Tech &amp; Digital Chambers
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-champagne/55 bg-champagne/10 px-3.5 py-1.5 font-data text-[10.5px] font-semibold uppercase tracking-[0.12em] text-champagne transition-all duration-200 hover:-translate-y-0.5 hover:border-imperial hover:bg-champagne hover:text-midnight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
        >
          <span>Build Your Digital Chamber</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Interactive Advocate & Law Firm Digital Chamber Showcase Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="developer-agency-modal-title"
          data-rla-editor-ui="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-midnight/85 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />

          {/* Modal Card */}
          <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-champagne/45 bg-[#0f172a] text-ivory shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)] animate-chamber-enter">
            {/* Top Accent Border */}
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-champagne via-imperial to-champagne"
            />

            <div className="p-6 sm:p-7">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-champagne/40 bg-champagne/10 px-2.5 py-0.5 font-data text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Bespoke AI Legal-Tech Platform
                  </span>
                  <h3
                    id="developer-agency-modal-title"
                    className="mt-2 font-serif text-xl font-medium text-ivory sm:text-2xl"
                  >
                    Build Your Law Firm&apos;s Digital AI Chamber
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ivory/70 sm:text-[13px]">
                    Designed exclusively for Senior Advocates, High Court
                    Chambers, and Corporate Law Firms seeking prestige,
                    automation, and high-value client conversions.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close Digital Chamber showcase modal"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/15 bg-midnight/60 text-ivory/75 transition-colors hover:border-champagne hover:text-champagne"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Included Modules Grid */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {CHAMBER_SUITE_FEATURES.map((feature, index) => {
                  const Icon = feature.icon;
                  const isWide = index === CHAMBER_SUITE_FEATURES.length - 1;
                  return (
                    <div
                      key={feature.title}
                      className={`rounded-sm border border-champagne/20 bg-midnight/75 p-3.5 transition-colors hover:border-champagne/50 ${
                        isWide ? "sm:col-span-2" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-champagne/45 bg-champagne/10 text-champagne">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-serif text-[14.5px] font-semibold text-ivory">
                            {feature.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-ivory/70">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Architect Credentials & Conversion CTA */}
              <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-sm border border-champagne/30 bg-gradient-to-r from-midnight to-[#131d3b] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="flex items-center gap-1.5 font-data text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Lead Architect &amp; Legal-Tech Engineer
                  </p>
                  <p className="mt-0.5 font-serif text-base font-semibold text-ivory">
                    Muhammad Adeel Asif
                  </p>
                  <p className="font-data text-xs text-ivory/65">
                    Direct WhatsApp &amp; Consultation:{" "}
                    <span className="font-semibold text-champagne">
                      {ARCHITECT_DISPLAY_PHONE}
                    </span>
                  </p>
                </div>

                <a
                  href={demoWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold w-full shrink-0 justify-center px-5 py-3 text-xs shadow-[0_10px_26px_-8px_rgba(197,160,89,0.6)] sm:w-auto"
                >
                  <MessageCircle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  Book Free Demo on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
