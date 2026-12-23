import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, Download, Menu, Pencil, Scale, UserPen } from "lucide-react";
import {
  ANDROID_APK_DOWNLOAD_URL,
  ANDROID_APK_FILENAME,
  PUBLIC_HEADER_NAV_ITEMS,
} from "@/config/site";
import { APP_VERSION_LABEL } from "@/config/version";
import { cn } from "@/lib/utils/cn";
import { useLiveContentEditor } from "@/components/editor/LiveContentEditorProvider";
import { AnimatedLockIcon } from "@/components/ui/AnimatedLockIcon";
import { MobileNavigation } from "./MobileNavigation";

interface NavbarProps {
  firmName: string;
}

export function Navbar({ firmName }: NavbarProps) {
  const { pathname } = useLocation();
  const { isAuthenticatedEditor, isEditMode, setIsEditMode } =
    useLiveContentEditor();
  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<{
    key: string;
    pathname: string;
  } | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const syncScrollState = () => {
      setScrolled(window.scrollY > 24);
      setActiveHash(window.location.hash || "");
    };

    syncScrollState();
    window.addEventListener("scroll", syncScrollState, { passive: true });
    window.addEventListener("hashchange", syncScrollState);
    return () => {
      window.removeEventListener("scroll", syncScrollState);
      window.removeEventListener("hashchange", syncScrollState);
    };
  }, [pathname]);

  useEffect(() => {
    if (!openDropdown) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        navRef.current &&
        event.target instanceof Node &&
        !navRef.current.contains(event.target)
      ) {
        setOpenDropdown(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [openDropdown]);

  const isHrefActive = (href: string): boolean => {
    if (href.startsWith("/#")) {
      return pathname === "/" && activeHash === href.slice(1);
    }
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleNavClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    setOpenDropdown(null);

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

  const handleDropdownBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (
      !event.currentTarget.contains(event.relatedTarget as Node | null)
    ) {
      setOpenDropdown(null);
    }
  };

  return (
    <>
      <header
        data-web-only-chrome="true"
        className={cn(
          "fixed inset-x-0 top-0 z-40 border-b py-3.5 transition-all duration-300",
          scrolled
            ? "border-champagne/30 bg-midnight shadow-[0_8px_30px_-12px_rgba(10,17,40,0.65)] backdrop-blur-md"
            : "border-champagne/25 bg-midnight/95 backdrop-blur-sm"
        )}
      >
        <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-2 px-5 sm:px-6 lg:px-4 xl:gap-2.5 xl:px-4 2xl:gap-4 2xl:px-6">
          {/* Brand Crest */}
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne lg:gap-1.5 xl:gap-2 2xl:gap-2.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy/90 text-champagne transition-colors group-hover:border-imperial group-hover:text-imperial lg:h-7 lg:w-7 xl:h-8 xl:w-8 2xl:h-9 2xl:w-9">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="block whitespace-nowrap font-serif text-sm font-semibold uppercase tracking-[0.12em] text-ivory lg:text-[10.5px] lg:tracking-[0.03em] xl:text-[12px] xl:tracking-[0.07em] 2xl:text-[13.5px] 2xl:tracking-[0.09em]">
                {firmName}
              </span>
              <span className="block whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.16em] text-champagne/90 lg:text-[7px] lg:tracking-[0.06em] xl:text-[8px] xl:tracking-[0.13em] 2xl:text-[8.5px] 2xl:tracking-[0.16em]">
                Advocates &amp; Legal Consultants
              </span>
              <span
                data-rla-editor-ui="true"
                className="mt-0.5 block whitespace-nowrap font-data text-[8px] font-normal uppercase leading-none tracking-[0.14em] text-ivory/60 lg:text-[6.5px] lg:tracking-[0.08em] xl:text-[7.5px] xl:tracking-[0.12em] 2xl:text-[8px] 2xl:tracking-[0.14em]"
              >
                {APP_VERSION_LABEL}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation — Single Crisp Row */}
          <nav
            ref={navRef}
            aria-label="Primary Navigation"
            className="hidden items-center gap-2.5 lg:flex xl:gap-3 2xl:gap-6"
          >
            {PUBLIC_HEADER_NAV_ITEMS.map((item) => {
              if ("children" in item) {
                const hasActiveChild = item.children.some((child) =>
                  isHrefActive(child.href)
                );
                const isDropdownOpen =
                  openDropdown?.key === item.label &&
                  openDropdown.pathname === pathname;
                const dropdownId = `nav-dropdown-${item.label
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`;

                return (
                  <div
                    key={item.label}
                    className="relative flex items-center"
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") {
                        setOpenDropdown({ key: item.label, pathname });
                      }
                    }}
                    onPointerLeave={(event) => {
                      if (event.pointerType === "mouse") {
                        setOpenDropdown(null);
                      }
                    }}
                    onBlur={handleDropdownBlur}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown((prev) =>
                          prev?.key === item.label &&
                          prev.pathname === pathname
                            ? null
                            : { key: item.label, pathname }
                        )
                      }
                      aria-expanded={isDropdownOpen}
                      aria-haspopup="true"
                      aria-controls={dropdownId}
                      className={cn(
                        "group relative inline-flex items-center gap-1 whitespace-nowrap py-1 text-[9.5px] font-medium uppercase tracking-[0.04em] transition-colors hover:!shadow-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne xl:text-[10.5px] xl:tracking-[0.08em] 2xl:text-[11.5px] 2xl:tracking-[0.1em]",
                        hasActiveChild || isDropdownOpen
                          ? "text-champagne"
                          : "text-ivory/85 hover:text-champagne"
                      )}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200",
                          isDropdownOpen && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-x-0 -bottom-1 h-[1.5px] origin-left bg-champagne transition-transform duration-200",
                          hasActiveChild || isDropdownOpen
                            ? "scale-x-100"
                            : "scale-x-0 group-hover:scale-x-100"
                        )}
                      />
                    </button>

                    {/* Dropdown Panel with seamless hover bridge */}
                    <div
                      id={dropdownId}
                      className={cn(
                        "absolute left-0 top-full z-50 pt-3 transition-all duration-200",
                        isDropdownOpen
                          ? "pointer-events-auto visible translate-y-0 opacity-100"
                          : "pointer-events-none invisible -translate-y-1.5 opacity-0"
                      )}
                    >
                      <ul className="w-60 overflow-hidden rounded-sm border border-champagne/30 border-t-2 border-t-champagne bg-midnight py-1.5 shadow-[0_18px_40px_-12px_rgba(4,9,24,0.9),0_0_0_1px_rgba(197,160,89,0.12)]">
                        {item.children.map((child) => {
                          const isChildActive = isHrefActive(child.href);
                          return (
                            <li
                              key={child.href}
                              className="border-b border-white/[0.06] last:border-b-0"
                            >
                              <Link
                                to={child.href}
                                onClick={(event) =>
                                  handleNavClick(event, child.href)
                                }
                                aria-current={
                                  isChildActive ? "page" : undefined
                                }
                                className={cn(
                                  "flex items-center justify-between px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors",
                                  isChildActive
                                    ? "bg-champagne/15 text-champagne"
                                    : "text-ivory/85 hover:bg-champagne/10 hover:text-champagne"
                                )}
                              >
                                <span>{child.label}</span>
                                {isChildActive && (
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rounded-full bg-champagne"
                                  />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                        {item.label === "About" && (
                          <li className="border-t border-champagne/25 bg-champagne/[0.06]">
                            <a
                              href={ANDROID_APK_DOWNLOAD_URL}
                              download={ANDROID_APK_FILENAME}
                              onClick={() => setOpenDropdown(null)}
                              className="flex items-center justify-between gap-2 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-champagne transition-colors hover:bg-champagne/15 hover:text-imperial"
                            >
                              <span>Download Android APK</span>
                              <Download
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>
                );
              }

              const isActive = isHrefActive(item.href);

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={(event) => handleNavClick(event, item.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group relative whitespace-nowrap py-1 text-[9.5px] font-medium uppercase tracking-[0.04em] transition-colors xl:text-[10.5px] xl:tracking-[0.08em] 2xl:text-[11.5px] 2xl:tracking-[0.1em]",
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
                      isActive
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100"
                    )}
                  />
                </Link>
              );
            })}

            <Link
              to="/admin/login"
              onClick={() => setOpenDropdown(null)}
              className="group relative inline-flex items-center gap-1 whitespace-nowrap py-1 text-[9.5px] font-medium uppercase tracking-[0.04em] text-ivory/85 transition-colors hover:text-champagne xl:gap-1.5 xl:text-[10.5px] xl:tracking-[0.08em] 2xl:text-[11.5px] 2xl:tracking-[0.1em]"
            >
              <AnimatedLockIcon className="h-3.5 w-3.5 shrink-0 text-champagne/95" />
              Counsel Portal
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-1 h-[1.5px] origin-left scale-x-0 bg-champagne transition-transform duration-200 group-hover:scale-x-100"
              />
            </Link>

            {isAuthenticatedEditor ? (
              <button
                type="button"
                data-rla-editor-ui="true"
                onClick={() => setIsEditMode(!isEditMode)}
                className={cn(
                  "group relative inline-flex items-center gap-1 whitespace-nowrap py-1 text-[9.5px] font-medium uppercase tracking-[0.04em] transition-colors hover:text-champagne hover:!shadow-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne xl:gap-1.5 xl:text-[10.5px] xl:tracking-[0.08em] 2xl:text-[11.5px] 2xl:tracking-[0.1em]",
                  isEditMode ? "text-champagne" : "text-ivory/85"
                )}
              >
                <Pencil
                  className="h-3 w-3 shrink-0 text-champagne/90"
                  aria-hidden="true"
                />
                {isEditMode ? "Edit Mode ON" : "Enable Edit Mode"}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 -bottom-1 h-[1.5px] origin-left bg-champagne transition-transform duration-200",
                    isEditMode
                      ? "scale-x-100"
                      : "scale-x-0 group-hover:scale-x-100"
                  )}
                />
              </button>
            ) : (
              <Link
                to={`/member/login?next=${encodeURIComponent(pathname || "/")}`}
                data-rla-editor-ui="true"
                onClick={() => setOpenDropdown(null)}
                className="group relative inline-flex items-center gap-1 whitespace-nowrap py-1 text-[9.5px] font-medium uppercase tracking-[0.04em] text-ivory/85 transition-colors hover:text-champagne xl:gap-1.5 xl:text-[10.5px] xl:tracking-[0.08em] 2xl:text-[11.5px] 2xl:tracking-[0.1em]"
              >
                <UserPen
                  className="h-3 w-3 shrink-0 text-champagne/90"
                  aria-hidden="true"
                />
                DevOps
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-1 h-[1.5px] origin-left scale-x-0 bg-champagne transition-transform duration-200 group-hover:scale-x-100"
                />
              </Link>
            )}
          </nav>

          {/* Direct Android APK Download Button (Positioned in Header Version Slot) */}
          <a
            href={ANDROID_APK_DOWNLOAD_URL}
            download={ANDROID_APK_FILENAME}
            data-rla-editor-ui="true"
            title={`Download ${firmName} Android App (.APK) — ${APP_VERSION_LABEL}`}
            className="hidden shrink-0 whitespace-nowrap rounded-sm bg-champagne px-2 py-2 text-[8.5px] font-semibold uppercase leading-none tracking-[0.04em] text-midnight shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-imperial lg:inline-flex lg:items-center lg:gap-1 xl:gap-1.5 xl:px-2.5 xl:py-2 xl:text-[9.5px] xl:tracking-[0.07em] 2xl:px-3.5 2xl:py-2.5 2xl:text-[10.5px] 2xl:tracking-[0.09em]"
          >
            <Download className="h-3 w-3 shrink-0 xl:h-3.5 xl:w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Download Android APK</span>
            <span className="xl:hidden">Android APK</span>
          </a>

          {/* Primary CTA & Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/contact"
              className="btn-gold hidden whitespace-nowrap px-2 py-2 text-[8.5px] tracking-[0.04em] lg:inline-flex xl:px-3 xl:py-2 xl:text-[10px] xl:tracking-[0.08em] 2xl:px-4 2xl:py-2.5 2xl:text-[11px] 2xl:tracking-[0.1em]"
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
