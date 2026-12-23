import { useEffect, useState } from "react";
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from "lucide-react";
import {
  ANDROID_APK_DOWNLOAD_URL,
  ANDROID_APK_FILENAME,
} from "@/config/site";
import { usePwaInstall } from "@/contexts/PwaInstallContext";

const DISMISS_STORAGE_KEY = "rla_pwa_banner_dismissed_at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isBannerDismissedRecently(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function InstallAppPrompt() {
  const {
    isInstalled,
    isIos,
    isMobile,
    hasNativePrompt,
    guideOpen,
    closeGuide,
    promptInstall,
  } = usePwaInstall();

  const [bannerVisible, setBannerVisible] = useState(false);

  useEffect(() => {
    if (isInstalled) {
      setBannerVisible(false);
      return;
    }

    // Show subtle bottom install bar automatically on mobile (when native prompt or iOS Safari is available)
    const eligible = isMobile && (hasNativePrompt || isIos);
    if (!eligible || isBannerDismissedRecently()) {
      return;
    }

    const timer = window.setTimeout(() => {
      setBannerVisible(true);
    }, 2800);

    return () => window.clearTimeout(timer);
  }, [isInstalled, isMobile, hasNativePrompt, isIos]);

  function handleDismissBanner() {
    setBannerVisible(false);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage restrictions
    }
  }

  return (
    <>
      {/* Sleek Mobile Install App Banner */}
      {bannerVisible && !isInstalled && (
        <div
          data-rla-editor-ui="true"
          role="region"
          aria-label="Install Rehmat Law Associates mobile app"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-sm border border-champagne/45 bg-midnight/95 p-3.5 text-ivory shadow-[0_18px_45px_-12px_rgba(4,9,24,0.9)] backdrop-blur-md lg:hidden"
        >
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="Rehmat Law Associates Lahore mobile app icon"
              width={44}
              height={44}
              loading="lazy"
              decoding="async"
              className="h-11 w-11 shrink-0 rounded-sm border border-champagne/40"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-sm font-semibold text-ivory">
                Rehmat Law Associates
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-ivory/75">
                Install app on your phone for instant Case Tracking &amp; Societies access.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setBannerVisible(false);
                  void promptInstall();
                }}
                className="inline-flex items-center gap-1.5 rounded-sm bg-champagne px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-midnight transition-colors hover:bg-imperial"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Install
              </button>
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Dismiss install prompt"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ivory/60 transition-colors hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step-by-step Mobile Install Guide Modal (iOS Safari / Manual Browser Fallback) */}
      {guideOpen && (
        <div
          data-rla-editor-ui="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-md rounded-sm border border-champagne/40 bg-midnight p-6 text-ivory shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/icon-192.png"
                  alt="Rehmat Law Associates Lahore mobile app icon"
                  width={44}
                  height={44}
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-11 shrink-0 rounded-sm border border-champagne/40"
                />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
                    Install Mobile Web App
                  </p>
                  <h3
                    id="pwa-install-guide-title"
                    className="font-serif text-lg font-semibold text-ivory"
                  >
                    Rehmat Law Associates
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={closeGuide}
                aria-label="Close install guide"
                className="rounded-sm p-1 text-ivory/60 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIos ? (
              <div className="mt-4 space-y-3 text-sm text-ivory/85">
                <p className="text-xs leading-relaxed text-ivory/75">
                  To install this app on your iPhone or iPad using Safari:
                </p>
                <ol className="space-y-2.5 text-xs">
                  <li className="flex items-start gap-2.5 rounded-sm border border-white/10 bg-navy/70 p-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne font-data text-[11px] font-bold text-midnight">
                      1
                    </span>
                    <span className="leading-relaxed">
                      Tap the{" "}
                      <strong className="inline-flex items-center gap-1 text-champagne">
                        <Share className="h-3.5 w-3.5" aria-hidden="true" />
                        Share
                      </strong>{" "}
                      button in Safari&apos;s bottom toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-sm border border-white/10 bg-navy/70 p-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne font-data text-[11px] font-bold text-midnight">
                      2
                    </span>
                    <span className="leading-relaxed">
                      Scroll down and tap{" "}
                      <strong className="inline-flex items-center gap-1 text-champagne">
                        <PlusSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Add to Home Screen
                      </strong>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-sm border border-white/10 bg-navy/70 p-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne font-data text-[11px] font-bold text-midnight">
                      3
                    </span>
                    <span className="leading-relaxed">
                      Tap <strong className="text-champagne">Add</strong> in the
                      top-right corner to launch it like a native app.
                    </span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-ivory/85">
                <a
                  href={ANDROID_APK_DOWNLOAD_URL}
                  download={ANDROID_APK_FILENAME}
                  onClick={closeGuide}
                  className="btn-gold w-full justify-center py-2.5 text-xs"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Android App (.APK)
                </a>
                <p className="text-xs leading-relaxed text-ivory/75">
                  Or install directly from Chrome / Edge:
                </p>
                <ol className="space-y-2.5 text-xs">
                  <li className="flex items-start gap-2.5 rounded-sm border border-white/10 bg-navy/70 p-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne font-data text-[11px] font-bold text-midnight">
                      1
                    </span>
                    <span className="leading-relaxed">
                      Tap the browser menu{" "}
                      <strong className="inline-flex items-center gap-0.5 text-champagne">
                        <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                        Menu
                      </strong>{" "}
                      in the top-right corner of Chrome or Edge.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-sm border border-white/10 bg-navy/70 p-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-champagne font-data text-[11px] font-bold text-midnight">
                      2
                    </span>
                    <span className="leading-relaxed">
                      Select{" "}
                      <strong className="inline-flex items-center gap-1 text-champagne">
                        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                        Install app
                      </strong>{" "}
                      or <strong className="text-champagne">Add to Home screen</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={closeGuide}
                className="btn-gold px-5 py-2 text-xs"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
