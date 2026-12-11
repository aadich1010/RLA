"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Scale, Lock } from "lucide-react";
import { PUBLIC_NAV_ITEMS } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { MobileNavigation } from "./MobileNavigation";

interface NavbarProps {
  firmName: string;
}

export function Navbar({ firmName }: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const syncScrollState = () => {
      setScrolled(window.scrollY > 24);

      if (pathname === "/") {
        const videosEl = document.getElementById("videos-section");
        if (videosEl) {
          const rect = videosEl.getBoundingClientRect();
          const inView = rect.top <= 140 && rect.bottom >= 140;
          setActiveHash(inView ? "#videos-section" : "");
          return;
        }
      }
      setActiveHash("");
    };

    syncScrollState();
    window.addEventListener("scroll", syncScrollState, { passive: true });
    window.addEventListener("hashchange", syncScrollState);
    return () => {
      window.removeEventListener("scroll", syncScrollState);
      window.removeEventListener("hashchange", syncScrollState);
    };
  }, [pathname]);

  const handleNavClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith("/#") && pathname === "/") {
      const targetId = href.slice(2);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        event.preventDefault();
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `#${targetId}`);
        setActiveHash(`#${targetId}`);
      }
    } else if (href === "/" && pathname === "/") {
      setActiveHash("");
    }
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 border-b py-3.5 transition-all duration-300",
          scrolled
            ? "border-champagne/30 bg-midnight shadow-[0_8px_30px_-12px_rgba(10,17,40,0.65)] backdrop-blur-md"
            : "border-champagne/25 bg-midnight/95 backdrop-blur-sm"
        )}
      >
        <div className="container flex items-center justify-between gap-2 lg:px-4 xl:gap-3 xl:px-6">
          {/* Brand Crest */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne xl:gap-2.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne transition-colors group-hover:border-imperial group-hover:text-imperial lg:h-8 lg:w-8 xl:h-9 xl:w-9">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="block whitespace-nowrap font-serif text-sm font-semibold uppercase tracking-[0.12em] text-ivory lg:text-[11px] lg:tracking-[0.04em] xl:text-[13px] xl:tracking-[0.09em] 2xl:text-[14px] 2xl:tracking-[0.11em]">
                {firmName}
              </span>
              <span className="block whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.16em] text-champagne/90 lg:text-[7.5px] lg:tracking-[0.08em] xl:text-[8.5px] xl:tracking-[0.15em] 2xl:text-[9px] 2xl:tracking-[0.17em]">
                Advocates &amp; Legal Consultants
              </span>
            </div>
          </Link>

          {/* Desktop Navigation — Single Crisp Row */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-2 lg:flex xl:gap-3 2xl:gap-3.5"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isHashLink = item.href.startsWith("/#");
              const isActive = isHashLink
                ? pathname === "/" && activeHash === item.href.slice(1)
                : item.href === "/"
                  ? pathname === "/" && activeHash !== "#videos-section"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(event) => handleNavClick(event, item.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative whitespace-nowrap py-1 text-[9px] font-medium uppercase tracking-[0.02em] transition-colors xl:text-[10.5px] xl:tracking-[0.05em] 2xl:text-[11px] 2xl:tracking-[0.07em]",
                    isActive
                      ? "text-champagne"
                      : "text-ivory/85 hover:text-champagne"
                  )}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 -bottom-1 h-[1.5px] origin-left bg-champagne transition-transform duration-200",
                      isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    )}
                  />
                </Link>
              );
            })}

            <Link
              href="/admin/login"
              className="group relative inline-flex items-center gap-1 whitespace-nowrap py-1 text-[9px] font-medium uppercase tracking-[0.02em] text-ivory/85 transition-colors hover:text-champagne xl:gap-1.5 xl:text-[10.5px] xl:tracking-[0.05em] 2xl:text-[11px] 2xl:tracking-[0.07em]"
            >
              <Lock className="h-3 w-3 shrink-0 text-champagne/90" aria-hidden="true" />
              Counsel Portal
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-1 h-[1.5px] origin-left scale-x-0 bg-champagne transition-transform duration-200 group-hover:scale-x-100"
              />
            </Link>
          </nav>

          {/* Primary CTA & Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/contact"
              className="btn-gold hidden whitespace-nowrap px-2.5 py-2 text-[9px] tracking-[0.05em] lg:inline-flex xl:px-3.5 xl:py-2 xl:text-[10.5px] xl:tracking-[0.1em] 2xl:px-4 2xl:py-2.5 2xl:text-[11px]"
            >
              Free Consultation
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-white/20 text-ivory transition-colors hover:border-champagne hover:text-champagne lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavigation
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        pathname={pathname}
        firmName={firmName}
      />
    </>
  );
}
