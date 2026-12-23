import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { X, ArrowRight, Scale, ChevronDown, Pencil, UserPen, Smartphone, Download } from "lucide-react";
import {
  ANDROID_APK_DOWNLOAD_URL,
  ANDROID_APK_FILENAME,
  PUBLIC_HEADER_NAV_ITEMS,
} from "@/config/site";
import { APP_VERSION_LABEL } from "@/config/version";
import { cn } from "@/lib/utils/cn";
import { useLiveContentEditor } from "@/components/editor/LiveContentEditorProvider";
import { usePwaInstall } from "@/contexts/PwaInstallContext";
import { AnimatedLockIcon } from "@/components/ui/AnimatedLockIcon";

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
  const { isAuthenticatedEditor, isEditMode, setIsEditMode } =
    useLiveContentEditor();
  const { isInstalled, promptInstall } = usePwaInstall();
  const [expandedDropdowns, setExpandedDropdowns] = useState<
    Record<string, boolean>
  >({});

  const handleClose = useCallback(() => {
    setExpandedDropdowns({});
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, handleClose]);

  const isHrefActive = (href: string): boolean => {
    if (href.startsWith("/#")) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith("/#") && pathname === "/") {
      const targetId = href.slice(2);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        event.preventDefault();
        handleClose();
        window.requestAnimationFrame(() => {
          targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
          window.history.replaceState(null, "", `#${targetId}`);
        });
        return;
      }
    }
    handleClose();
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
        onClick={handleClose}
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
            onClick={handleClose}
            aria-label="Close navigation menu"
            className="rounded-sm p-2 text-ivory/75 transition-colors hover:bg-white/10 hover:text-ivory"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-6 py-6" aria-label="Mobile links">
          <ul className="space-y-1">
            {PUBLIC_HEADER_NAV_ITEMS.map((item) => {
              if ("children" in item) {
                const hasActiveChild = item.children.some((child) =>
                  isHrefActive(child.href)
                );
                const isExpanded =
                  expandedDropdowns[item.label] ?? hasActiveChild;
                const submenuId = `mobile-submenu-${item.label
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`;

                return (
                  <li key={item.label} className="border-b border-white/5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDropdowns((prev) => ({
                          ...prev,
                          [item.label]: !isExpanded,
                        }))
                      }
                      aria-expanded={isExpanded}
                      aria-controls={submenuId}
                      className={cn(
                        "flex w-full items-center justify-between py-3.5 text-sm font-medium tracking-wide transition-colors hover:text-champagne hover:!shadow-none",
                        hasActiveChild || isExpanded
                          ? "text-champagne"
                          : "text-ivory/85"
                      )}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          isExpanded && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    {isExpanded && (
                      <ul
                        id={submenuId}
                        className="mb-3 ml-2 space-y-0.5 border-l border-champagne/30 pl-4 pt-0.5"
                      >
                        {item.children.map((child) => {
                          const isChildActive = isHrefActive(child.href);
                          return (
                            <li key={child.href}>
                              <Link
                                to={child.href}
                                onClick={(event) =>
                                  handleLinkClick(event, child.href)
                                }
                                className={cn(
                                  "flex items-center justify-between py-2.5 text-[13px] font-medium tracking-wide transition-colors",
                                  isChildActive
                                    ? "text-champagne"
                                    : "text-ivory/75 hover:text-champagne"
                                )}
                              >
                                <span>{child.label}</span>
                                {isChildActive && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                                )}
                              </Link>
                            </li>
                          );
                        })}
                        {item.label === "About" && (
                          <li>
                            <a
                              href={ANDROID_APK_DOWNLOAD_URL}
                              download={ANDROID_APK_FILENAME}
                              onClick={handleClose}
                              className="flex items-center justify-between py-2.5 text-[13px] font-semibold tracking-wide text-champagne transition-colors hover:text-imperial"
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
                    )}
                  </li>
                );
              }

              const isActive = isHrefActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    to={item.href}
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
                to="/admin/login"
                onClick={handleClose}
                className="flex items-center justify-between border-b border-white/5 py-3.5 text-sm font-medium tracking-wide text-ivory/85 transition-colors hover:text-champagne"
              >
                <span className="inline-flex items-center gap-2">
                  <AnimatedLockIcon className="h-4 w-4 text-champagne" />
                  Counsel Portal
                </span>
              </Link>
            </li>
            <li data-rla-editor-ui="true">
              {isAuthenticatedEditor ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditMode(!isEditMode);
                    handleClose();
                  }}
                  className={cn(
                    "flex w-full items-center justify-between border-b border-white/5 py-3.5 text-sm font-medium tracking-wide transition-colors hover:text-champagne hover:!shadow-none",
                    isEditMode ? "text-champagne" : "text-ivory/85"
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <Pencil className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                    {isEditMode ? "Edit Mode ON" : "Enable Edit Mode"}
                  </span>
                  {isEditMode && (
                    <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                  )}
                </button>
              ) : (
                <Link
                  to={`/member/login?next=${encodeURIComponent(pathname || "/")}`}
                  onClick={handleClose}
                  className="flex items-center justify-between border-b border-white/5 py-3.5 text-sm font-medium tracking-wide text-ivory/85 transition-colors hover:text-champagne"
                >
                  <span className="inline-flex items-center gap-2">
                    <UserPen className="h-3.5 w-3.5 text-champagne" aria-hidden="true" />
                    DevOps
                  </span>
                </Link>
              )}
            </li>
          </ul>
        </nav>

        <div className="border-t border-white/10 p-6">
          <div className="mb-3.5 flex justify-center">
            <span
              data-rla-editor-ui="true"
              className="inline-flex select-none items-center rounded-sm border border-champagne/40 bg-champagne/10 px-3 py-1 font-data text-[10.5px] font-semibold uppercase tracking-[0.14em] text-champagne"
            >
              {APP_VERSION_LABEL}
            </span>
          </div>
          {!isInstalled && (
            <div data-rla-editor-ui="true" className="mb-3 space-y-2">
              <a
                href={ANDROID_APK_DOWNLOAD_URL}
                download={ANDROID_APK_FILENAME}
                onClick={handleClose}
                className="flex w-full items-center justify-center gap-2 rounded-sm border border-champagne bg-champagne/20 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-champagne transition-colors hover:bg-champagne hover:text-midnight"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Android APK
              </a>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  void promptInstall();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-sm border border-champagne/45 bg-champagne/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-champagne transition-colors hover:bg-champagne/20"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                Install Mobile Web App
              </button>
            </div>
          )}
          <Link
            to="/contact"
            onClick={handleClose}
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
