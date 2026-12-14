"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Scale, X } from "lucide-react";

const STORAGE_KEY = "rla_legal_notice_dismissed_v1";
const CHANGE_EVENT = "rla-legal-notice-change";

let dismissedInMemory = false;

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getClientSnapshot(): boolean {
  if (dismissedInMemory) return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "true";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

function dismissLegalNotice() {
  dismissedInMemory = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, "true");
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

interface LegalNoticePopupProps {
  firmName: string;
  verificationNotice?: string;
}

export function LegalNoticePopup({
  firmName,
  verificationNotice,
}: LegalNoticePopupProps) {
  const isOpen = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissLegalNotice();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-notice-popup-title"
    >
      {/* Dimmed Editorial Backdrop */}
      <div
        className="fixed inset-0 bg-midnight/75 backdrop-blur-sm"
        aria-hidden="true"
      />

      {/* Pop-Up Modal Window */}
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-sm border border-champagne/45 bg-white shadow-2xl">
        {/* Header Bar with Top-Right Cross Button */}
        <div className="flex items-center justify-between gap-4 border-b border-champagne/35 bg-midnight px-5 py-4 text-ivory sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy text-champagne">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                Legal Notice
              </p>
              <h2
                id="legal-notice-popup-title"
                className="font-serif text-sm font-semibold uppercase tracking-[0.1em] text-ivory sm:text-base"
              >
                {firmName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={dismissLegalNotice}
            aria-label="Close legal notice"
            title="Close"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-champagne/40 bg-navy/90 text-ivory transition-colors hover:border-champagne hover:bg-champagne hover:text-midnight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Legal Notice Text Body */}
        <div className="bg-ivory/60 px-5 py-5 sm:px-6 sm:py-6">
          <div className="border-l-2 border-champagne bg-white p-4 shadow-sm sm:p-5">
            <p className="text-sm leading-relaxed text-midnight/90">
              <strong className="font-semibold text-midnight">
                Legal Notice:
              </strong>{" "}
              Information presented on this website is provided for general
              informational purposes only and does not constitute formal legal
              advice or establish an advocate-client relationship. Confidential
              representation commences only upon formal engagement.
              {verificationNotice ? ` ${verificationNotice}` : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
