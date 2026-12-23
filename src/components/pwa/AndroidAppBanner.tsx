import { Download, ShieldCheck, Smartphone } from "lucide-react";
import {
  ANDROID_APK_DOWNLOAD_URL,
  ANDROID_APK_FILENAME,
} from "@/config/site";
import { usePwaInstall } from "@/contexts/PwaInstallContext";

interface AndroidAppBannerProps {
  firmName: string;
}

/**
 * Dedicated Android APK & Mobile Web App download banner on the Home screen.
 * Automatically hidden when the user is already inside the installed standalone app.
 */
export function AndroidAppBanner({ firmName }: AndroidAppBannerProps) {
  const { isInstalled, isStandalone, promptInstall } = usePwaInstall();

  if (isInstalled || isStandalone) {
    return null;
  }

  return (
    <section
      id="android-app-section"
      aria-labelledby="android-app-heading"
      data-web-only-chrome="true"
      className="border-t border-midnight/10 bg-white py-10 lg:py-12"
    >
      <div className="container">
        <div className="relative overflow-hidden rounded-sm border border-champagne/40 bg-midnight p-6 text-ivory shadow-editorial-lg sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 85% 20%, #C5A059 0%, transparent 45%), radial-gradient(circle at 10% 90%, #C5A059 0%, transparent 40%)",
            }}
          />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <img
                src="/icons/icon-192.png"
                alt={`${firmName} Official Android Mobile App Icon`}
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="h-14 w-14 shrink-0 rounded-md border border-champagne/50 shadow-md sm:h-[60px] sm:w-[60px]"
              />
              <div className="max-w-xl">
                <p className="editorial-kicker mb-1.5 text-[10px]">
                  Official Android Mobile App
                </p>
                <h2
                  id="android-app-heading"
                  className="font-serif text-xl font-medium tracking-tight text-ivory sm:text-2xl"
                >
                  Download the {firmName} Android App
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ivory/75 sm:text-sm">
                  Get instant mobile access to Court Case Tracking, 18 bilingual
                  English &amp; Urdu legal drafts, practice areas, and chambers
                  support in a fast standalone app.
                </p>
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-champagne/90">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Verified Official APK &bull; Signed Release &bull; Free Download
                  </span>
                </p>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row">
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download={ANDROID_APK_FILENAME}
                className="btn-gold whitespace-nowrap px-5 py-3.5 text-xs shadow-editorial"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Download Android APK
              </a>
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="btn-outline-light whitespace-nowrap px-5 py-3.5 text-xs"
              >
                <Smartphone className="h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
                Install Web App
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
