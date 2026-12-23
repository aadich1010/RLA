import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __rlaDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

interface PwaInstallContextValue {
  isInstalled: boolean;
  isStandalone: boolean;
  isIos: boolean;
  isMobile: boolean;
  hasNativePrompt: boolean;
  canShowInstallAction: boolean;
  guideOpen: boolean;
  openGuide: () => void;
  closeGuide: () => void;
  promptInstall: () => Promise<void>;
}

const PwaInstallContext = createContext<PwaInstallContextValue>({
  isInstalled: false,
  isStandalone: false,
  isIos: false,
  isMobile: false,
  hasNativePrompt: false,
  canShowInstallAction: false,
  guideOpen: false,
  openGuide: () => {},
  closeGuide: () => {},
  promptInstall: async () => {},
});

export function usePwaInstall(): PwaInstallContextValue {
  return useContext(PwaInstallContext);
}

const PWA_SESSION_KEY = "rla_pwa_session";

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    window.matchMedia?.("(display-mode: minimal-ui)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  const twaReferrer = document.referrer?.startsWith("android-app://") ?? false;

  // Fallback for OEM Android launchers (MIUI, ColorOS, Samsung) that launch
  // manifest start_url ("/?source=pwa") in shortcut mode on mobile screens.
  let pwaMobileSession = false;
  const isMobileViewport = window.innerWidth <= 1024;
  if (isMobileViewport) {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("source") === "pwa") {
        window.sessionStorage.setItem(PWA_SESSION_KEY, "1");
        pwaMobileSession = true;
      } else if (window.sessionStorage.getItem(PWA_SESSION_KEY) === "1") {
        pwaMobileSession = true;
      }
    } catch {
      // Ignore restricted sessionStorage environments
    }
  }

  return Boolean(
    mediaStandalone || iosStandalone || twaReferrer || pwaMobileSession
  );
}

function detectIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isClassicIos = /iphone|ipad|ipod/i.test(ua);
  const isIpadOs =
    navigator.platform === "MacIntel" && (navigator.maxTouchPoints ?? 0) > 1;
  return isClassicIos || isIpadOs;
}

function detectMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    detectIos() ||
    /android|webos|blackberry|iemobile|opera mini/i.test(
      navigator.userAgent || ""
    )
  );
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() => {
      if (typeof window !== "undefined" && window.__rlaDeferredInstallPrompt) {
        return window.__rlaDeferredInstallPrompt;
      }
      return null;
    });
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    detectStandalone()
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    detectStandalone()
  );
  const [isIos] = useState<boolean>(() => detectIos());
  const [isMobile] = useState<boolean>(() => detectMobile());
  const [guideOpen, setGuideOpen] = useState(false);

  // Sync HTML standalone data attribute so CSS rules apply consistently across iOS, Android WebAPK, and Play Store TWA
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isStandalone) {
      document.documentElement.setAttribute("data-pwa-standalone", "true");
    } else {
      document.documentElement.removeAttribute("data-pwa-standalone");
    }
  }, [isStandalone]);

  // Register Service Worker for native mobile PWA / WebAPK installability & offline shell
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const isSecure =
      window.isSecureContext ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecure) return;

    const registerSw = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          if (registration.waiting) {
            registration.waiting.postMessage({ type: "SKIP_WAITING" });
          }
          registration.addEventListener("updatefound", () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (
                installing.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                installing.postMessage({ type: "SKIP_WAITING" });
              }
            });
          });
        })
        .catch(() => {
          // Gracefully skip if browser blocks SW in private/restricted mode
        });
    };

    if (document.readyState === "complete") {
      registerSw();
    } else {
      window.addEventListener("load", registerSw, { once: true });
      return () => window.removeEventListener("load", registerSw);
    }
  }, []);

  // Listen for Chrome/Edge/Android native installability and standalone display-mode changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.__rlaDeferredInstallPrompt) {
      setDeferredPrompt(window.__rlaDeferredInstallPrompt);
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      window.__rlaDeferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      window.__rlaDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setGuideOpen(false);
      toast.success("Rehmat Law Associates has been installed on your device.");
    };

    const standaloneQuery = window.matchMedia?.("(display-mode: standalone)");
    const fullscreenQuery = window.matchMedia?.("(display-mode: fullscreen)");
    const minimalQuery = window.matchMedia?.("(display-mode: minimal-ui)");
    const handleDisplayModeChange = () => {
      const nextStandalone = detectStandalone();
      setIsStandalone(nextStandalone);
      if (nextStandalone) {
        setIsInstalled(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("resize", handleDisplayModeChange);
    standaloneQuery?.addEventListener?.("change", handleDisplayModeChange);
    fullscreenQuery?.addEventListener?.("change", handleDisplayModeChange);
    minimalQuery?.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("resize", handleDisplayModeChange);
      standaloneQuery?.removeEventListener?.("change", handleDisplayModeChange);
      fullscreenQuery?.removeEventListener?.("change", handleDisplayModeChange);
      minimalQuery?.removeEventListener?.("change", handleDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (isInstalled || isStandalone) {
      toast.info("Rehmat Law Associates is already installed.");
      return;
    }

    const activePrompt = deferredPrompt ?? window.__rlaDeferredInstallPrompt ?? null;
    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        window.__rlaDeferredInstallPrompt = null;
        setDeferredPrompt(null);
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
        }
        return;
      } catch {
        window.__rlaDeferredInstallPrompt = null;
        setDeferredPrompt(null);
      }
    }

    // Fallback: open clear iOS / Android step-by-step install guide modal
    setGuideOpen(true);
  }, [deferredPrompt, isInstalled, isStandalone]);

  const openGuide = useCallback(() => setGuideOpen(true), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      isInstalled: isInstalled || isStandalone,
      isStandalone,
      isIos,
      isMobile,
      hasNativePrompt: deferredPrompt !== null,
      canShowInstallAction:
        !isInstalled && !isStandalone && (deferredPrompt !== null || isMobile),
      guideOpen,
      openGuide,
      closeGuide,
      promptInstall,
    }),
    [
      isInstalled,
      isStandalone,
      isIos,
      isMobile,
      deferredPrompt,
      guideOpen,
      openGuide,
      closeGuide,
      promptInstall,
    ]
  );

  return (
    <PwaInstallContext.Provider value={value}>
      {children}
    </PwaInstallContext.Provider>
  );
}
