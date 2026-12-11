"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  Scale,
  Briefcase,
  SearchCheck,
  Video,
  Settings,
  FolderX,
  LogOut,
  ExternalLink,
  X,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { adminLogoutAction } from "@/actions/auth";

export const ADMIN_NAV_ITEMS = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "RLA Cases", href: "/admin/rla-cases", icon: Briefcase, exact: false },
  { label: "Previous Cases", href: "/admin/cases", icon: Scale, exact: false },
  { label: "Case Tracker", href: "/admin/tracker", icon: SearchCheck, exact: false },
  { label: "Inquiries", href: "/admin/inquiries", icon: Inbox, exact: false },
  { label: "Legal Videos", href: "/admin/videos", icon: Video, exact: false },
  { label: "Deleted Cases", href: "/admin/deleted-cases", icon: FolderX, exact: false },
  { label: "Settings", href: "/admin/settings", icon: Settings, exact: false },
] as const;

interface AdminSidebarProps {
  pendingInquiriesCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function AdminSidebar({
  pendingInquiriesCount,
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
}: AdminSidebarProps) {
  const pathname = usePathname();

  function renderContent(isCompact: boolean, isMobileDrawer: boolean) {
    return (
      <div className="flex h-full flex-col bg-midnight text-ivory">
        {/* Brand Header */}
        <div
          className={cn(
            "flex items-center border-b border-white/10 py-5",
            isCompact ? "justify-center px-2" : "justify-between gap-2 px-5"
          )}
        >
          {!isCompact && (
            <Link
              href="/admin"
              onClick={onCloseMobile}
              className="flex min-w-0 items-center gap-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-navy text-champagne">
                <Scale className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-semibold uppercase tracking-[0.14em] text-ivory">
                  Rehmat Law
                </p>
                <p className="truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  Admin CMS
                </p>
              </div>
            </Link>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
              className="rounded-sm p-1.5 text-ivory/70 hover:bg-white/10 hover:text-ivory"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
              title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-white/15 text-ivory/85 transition-colors hover:border-champagne/60 hover:bg-white/10 hover:text-champagne"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Admin navigation"
          className={cn(
            "flex-1 overflow-y-auto py-6",
            isCompact ? "px-2" : "px-3.5"
          )}
        >
          {!isCompact && (
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/40">
              Chambers Management
            </p>
          )}
          <ul className="space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onCloseMobile}
                    title={isCompact ? item.label : undefined}
                    aria-label={isCompact ? item.label : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex items-center rounded-sm py-2.5 text-sm font-medium transition-all duration-200",
                      isCompact
                        ? "justify-center px-2"
                        : "justify-between px-3.5",
                      isActive
                        ? "border-l-2 border-champagne bg-navy text-champagne shadow-[inset_0_0_0_1px_rgba(197,160,89,0.2)]"
                        : "border-l-2 border-transparent text-ivory/75 hover:border-champagne/80 hover:bg-navy/90 hover:text-champagne hover:shadow-[inset_0_0_0_1px_rgba(197,160,89,0.18)]"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!isCompact && <span>{item.label}</span>}
                    </span>
                    {item.href === "/admin/inquiries" &&
                      pendingInquiriesCount > 0 &&
                      (isCompact ? (
                        <span
                          aria-hidden="true"
                          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-champagne"
                        />
                      ) : (
                        <span className="rounded-sm bg-champagne px-1.5 py-0.5 font-data text-[10px] font-bold text-midnight">
                          {pendingInquiriesCount}
                        </span>
                      ))}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer Actions */}
        <div
          className={cn(
            "space-y-2 border-t border-white/10",
            isCompact ? "p-2.5" : "p-4"
          )}
        >
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            title={isCompact ? "View Public Website" : undefined}
            aria-label={isCompact ? "View Public Website" : undefined}
            className={cn(
              "flex w-full items-center rounded-sm border border-white/10 py-2 text-xs font-medium text-ivory/75 transition-all duration-200 hover:border-champagne hover:bg-champagne/15 hover:text-champagne hover:shadow-[0_0_0_1px_rgba(197,160,89,0.3)]",
              isCompact ? "justify-center px-2" : "justify-between px-3.5"
            )}
          >
            {!isCompact && <span>View Public Website</span>}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </Link>

          <form action={adminLogoutAction}>
            <button
              type="submit"
              title={isCompact ? "Sign Out" : undefined}
              aria-label={isCompact ? "Sign Out" : undefined}
              className={cn(
                "flex w-full items-center rounded-sm border border-transparent py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-red-300 transition-all duration-200 hover:border-red-400/40 hover:bg-red-950/75 hover:text-red-100",
                isCompact ? "justify-center px-2" : "gap-2.5 px-3.5"
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!isCompact && <span>Sign Out</span>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Collapsible Sidebar (Full Sidebar <-> Single Icon Rail) */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-champagne/20 transition-all duration-300 ease-in-out lg:block",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">
          {renderContent(collapsed, false)}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin sidebar navigation"
        >
          <div
            className="fixed inset-0 bg-midnight/75 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {renderContent(false, true)}
          </div>
        </div>
      )}
    </>
  );
}
