import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  ChevronLeft,
  FileText,
  Home,
  Images,
  Lock,
  Menu,
  Phone,
  Scale,
  SearchCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { ResolvedFirmConfig } from "@/types";

const ROUTE_SCREEN_TITLES: Record<string, string> = {
  "/": "Rehmat Law Associates",
  "/services": "Practice Areas",
  "/ai-chamber": "AI Digital Chamber",
  "/downloads": "Drafts & Downloads",
  "/track-case": "Court Case Tracking",
  "/cooperative-societies": "Cooperative Societies",
  "/about": "About & Legal Team",
  "/videos": "Legal Insights",
  "/gallery": "Chambers Gallery",
  "/contact": "Contact Chambers",
};

const APP_DRAWER_LINKS = [
  { label: "Court Case Tracking", href: "/track-case", icon: SearchCheck },
  { label: "Cooperative Societies", href: "/cooperative-societies", icon: Building2 },
  { label: "About & Legal Team", href: "/about", icon: Users },
  { label: "Legal Insights", href: "/videos", icon: Video },
  { label: "Chambers Gallery", href: "/gallery", icon: Images },
  { label: "Counsel Portal (Admin)", href: "/admin/login", icon: Lock },
] as const;

interface StandaloneAppShellProps {
  config: ResolvedFirmConfig;
}

/**
 * Native Mobile App Top Bar + 4-Tab Bottom Navigation Bar.
 * Rendered ONLY when running as an installed standalone PWA or Google Play Store TWA
 * (paired with `@media all and (display-mode: standalone)` CSS rules in globals.css).
 */
export function StandaloneAppHeader({ config }: StandaloneAppShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isHome = pathname === "/";
  const screenTitle = isHome
    ? config.firmName
    : (ROUTE_SCREEN_TITLES[pathname] ?? config.firmName);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [drawerOpen]);

  function handleBackNavigation() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  }

  return (
    <>
      <header
        data-standalone-app-chrome="true"
        data-pwa-app-header="true"
        data-rla-editor-ui="true"
        className="fixed inset-x-0 top-0 z-40 select-none border-b border-champagne/30 bg-[#0f172a]/95 text-ivory shadow-[0_6px_24px_-10px_rgba(0,0,0,0.65)] backdrop-blur-md"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="flex h-14 items-center justify-between gap-2 px-3">
          {/* Left: Back Button on inner routes, Brand Emblem on Home */}
          <div className="flex w-10 shrink-0 items-center justify-start">
            {isHome ? (
              <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-champagne/50 bg-midnight text-champagne">
                <Scale className="h-4 w-4" aria-hidden="true" />
              </div>
            ) : (
              <button
                type="button"
                onClick={handleBackNavigation}
                aria-label="Go back"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 bg-midnight/70 text-ivory transition-colors active:scale-95 hover:border-champagne hover:text-champagne"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Center: Screen Title */}
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate font-serif text-[15px] font-semibold tracking-[0.04em] text-ivory">
              {screenTitle}
            </p>
            {isHome && (
              <p className="truncate text-[9px] font-semibold uppercase tracking-[0.2em] text-champagne">
                Advocates &bull; Lahore, Pakistan
              </p>
            )}
          </div>

          {/* Right: App Menu Drawer Trigger */}
          <div className="flex w-10 shrink-0 items-center justify-end">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open app menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 bg-midnight/70 text-ivory transition-colors active:scale-95 hover:border-champagne hover:text-champagne"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Compact App Quick-Access Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="App quick navigation menu"
          data-standalone-app-chrome="true"
          data-rla-editor-ui="true"
          className="fixed inset-0 z-50 select-none"
        >
          <div
            className="fixed inset-0 bg-midnight/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            className="fixed inset-y-0 right-0 flex w-72 max-w-[84vw] flex-col border-l border-champagne/30 bg-[#0f172a] text-ivory shadow-2xl"
            style={{
              paddingTop: "env(safe-area-inset-top, 0px)",
              paddingBottom: "env(safe-area-inset-bottom, 0px)",
            }}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Scale className="h-4 w-4 text-champagne" aria-hidden="true" />
                <span className="font-serif text-sm font-semibold uppercase tracking-[0.12em]">
                  More Services
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close app menu"
                className="rounded-sm p-1.5 text-ivory/75 hover:bg-white/10 hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Standalone app menu" className="flex-1 overflow-y-auto p-3">
              <ul className="space-y-1">
                {APP_DRAWER_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-sm px-3.5 py-3 text-sm font-medium transition-colors",
                          active
                            ? "border-l-2 border-champagne bg-midnight text-champagne"
                            : "text-ivory/85 hover:bg-midnight/70 hover:text-champagne"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="border-t border-white/10 px-5 py-3.5 text-center text-[10px] uppercase tracking-[0.18em] text-ivory/50">
              {config.firmName} &bull; Lahore
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function StandaloneBottomNav(_props: StandaloneAppShellProps) {
  const { pathname } = useLocation();

  const tabs = [
    {
      id: "home",
      label: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      id: "services",
      label: "Practice Areas",
      href: "/services",
      icon: Scale,
      isActive: pathname === "/services",
    },
    {
      id: "downloads",
      label: "Drafts & Downloads",
      href: "/downloads",
      icon: FileText,
      isActive: pathname === "/downloads",
    },
    {
      id: "contact",
      label: "Contact",
      href: "/contact",
      icon: Phone,
      isActive: pathname === "/contact",
    },
  ] as const;

  return (
    <nav
      aria-label="Mobile App Navigation"
      data-standalone-app-chrome="true"
      data-pwa-bottom-nav="true"
      data-rla-editor-ui="true"
      className="fixed inset-x-0 bottom-0 z-40 select-none border-t border-champagne/30 bg-[#0f172a]/98 text-ivory shadow-[0_-8px_28px_-10px_rgba(0,0,0,0.7)] backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4 items-stretch">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <li key={tab.id} className="flex">
              <Link
                to={tab.href}
                aria-current={tab.isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[58px] w-full flex-col items-center justify-center gap-1 px-1 py-2 text-center transition-colors active:scale-95",
                  tab.isActive
                    ? "text-champagne"
                    : "text-ivory/70 hover:text-ivory"
                )}
              >
                {tab.isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-champagne"
                  />
                )}
                <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                <span className="line-clamp-2 text-[9.5px] font-semibold leading-[1.15] tracking-[0.02em]">
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
