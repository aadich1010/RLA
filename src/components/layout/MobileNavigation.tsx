"use client";

import { useEffect, type MouseEvent } from "react";
import Link from "next/link";
import { X, ArrowRight, Scale, Lock } from "lucide-react";
import { PUBLIC_NAV_ITEMS } from "@/config/site";
import { cn } from "@/lib/utils/cn";

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
  pathname: string;
  firmName: string;
}

export function MobileNavigation({
  open,
  onClose,
  pathname,
  firmName,
}: MobileNavigationProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith("/#") && pathname === "/") {
      const targetId = href.slice(2);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        event.preventDefault();
        onClose();
        window.requestAnimationFrame(() => {
          targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
          window.history.replaceState(null, "", `#${targetId}`);
        });
        return;
      }
    }
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation"
    >
      <div
        className="fixed inset-0 bg-midnight/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-champagne/20 bg-midnight text-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-champagne" aria-hidden="true" />
            <span className="font-serif text-sm font-semibold uppercase tracking-[0.14em] text-ivory">
              {firmName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-sm p-2 text-ivory/75 transition-colors hover:bg-white/10 hover:text-ivory"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-6 py-6" aria-label="Mobile links">
          <ul className="space-y-1">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isHashLink = item.href.startsWith("/#");
              const isActive = isHashLink
                ? false
                : item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(event) => handleLinkClick(event, item.href)}
                    className={cn(
                      "flex items-center justify-between border-b border-white/5 py-3.5 text-sm font-medium tracking-wide transition-colors",
                      isActive
                        ? "text-champagne"
                        : "text-ivory/85 hover:text-champagne"
                    )}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                    )}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/admin/login"
                onClick={onClose}
                className="flex items-center justify-between border-b border-white/5 py-3.5 text-sm font-medium tracking-wide text-ivory/85 transition-colors hover:text-champagne"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                  Counsel Portal
                </span>
              </Link>
            </li>
          </ul>
        </nav>

        <div className="border-t border-white/10 p-6">
          <p className="animate-beta-blink mb-3.5 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-400">
            Beta and Testing Version
          </p>
          <Link
            href="/contact"
            onClick={onClose}
            className="btn-gold w-full justify-center"
          >
            Free Consultation
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <p className="mt-4 text-center text-[11px] uppercase tracking-[0.18em] text-ivory/50">
            Lahore, Pakistan
          </p>
        </div>
      </div>
    </div>
  );
}
