"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Scale } from "lucide-react";
import { PUBLIC_NAV_ITEMS } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { MobileNavigation } from "./MobileNavigation";

interface NavbarProps {
  firmName: string;
}

export function Navbar({ firmName }: NavbarProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 border-b border-champagne/25 py-3.5 transition-all duration-300",
          scrolled
            ? "bg-midnight/98 shadow-lg backdrop-blur-md"
            : "bg-midnight/95 backdrop-blur-sm"
        )}
      >
        <div className="container flex items-center justify-between gap-4">
          {/* Brand Crest */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne transition-colors group-hover:border-imperial group-hover:text-imperial">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="block whitespace-nowrap font-serif text-sm font-semibold uppercase tracking-[0.14em] text-ivory sm:text-[15px]">
                {firmName}
              </span>
              <span className="block whitespace-nowrap text-[9.5px] font-medium uppercase tracking-[0.2em] text-champagne/90">
                Advocates &amp; Legal Consultants
              </span>
            </div>
          </Link>

          {/* Desktop Navigation — Single Crisp Row */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-4 lg:flex xl:gap-6"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative whitespace-nowrap py-1 text-[11px] font-medium uppercase tracking-[0.11em] transition-colors xl:text-[12px]",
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
                      isActive ? "scale-x-100" : "scale-x-0"
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Primary CTA & Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/contact"
              className="btn-gold hidden whitespace-nowrap px-4 py-2.5 text-[11px] lg:inline-flex xl:px-5"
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
