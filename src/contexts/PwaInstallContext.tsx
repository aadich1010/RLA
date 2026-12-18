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

interface PwaInstallContextValue {
  isInstalled: boolean;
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

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: minimal-ui)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return Boolean(mediaStandalone || iosStandalone);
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
    /android|webos|blackberry|iemobile|opera mini/i.test(navigator.userAgent || "")
  );
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() =>
    detectStandalone()
  );
  const [isIos] = useState<boolean>(() => detectIos());
  const [isMobile] = useState<boolean>(() => detectMobile());
  const [guideOpen, setGuideOpen] = useState(false);

  // Register Service Worker for native mobile PWA installability & offline shell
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

  // Listen for Chrome/Edge/Android native installability events
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
      setGuideOpen(false);
      toast.success("Rehmat Law Associates has been installed on your device.");
    };

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
    const handleDisplayModeChange = () => {
      setIsInstalled(detectStandalone());
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery?.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery?.removeEventListener?.("change", handleDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (isInstalled) {
      toast.info("Rehmat Law Associates is already installed.");
      return;
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
        }
        return;
      } catch {
        setDeferredPrompt(null);
      }
    }

    // Fallback: open clear iOS / Android step-by-step install guide modal
    setGuideOpen(true);
  }, [deferredPrompt, isInstalled]);

  const openGuide = useCallback(() => setGuideOpen(true), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      isInstalled,
      isIos,
      isMobile,
      hasNativePrompt: deferredPrompt !== null,
      canShowInstallAction: !isInstalled && (deferredPrompt !== null || isMobile),
      guideOpen,
      openGuide,
      closeGuide,
      promptInstall,
    }),
    [
      isInstalled,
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
