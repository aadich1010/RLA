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
  LogOut,
  ExternalLink,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { adminLogoutAction } from "@/actions/auth";

export const ADMIN_NAV_ITEMS = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Inquiries", href: "/admin/inquiries", icon: Inbox, exact: false },
  { label: "Previous Cases", href: "/admin/cases", icon: Scale, exact: false },
  { label: "RLA Cases", href: "/admin/rla-cases", icon: Briefcase, exact: false },
  { label: "Case Tracker", href: "/admin/tracker", icon: SearchCheck, exact: false },
  { label: "Legal Videos", href: "/admin/videos", icon: Video, exact: false },
  { label: "Settings", href: "/admin/settings", icon: Settings, exact: false },
] as const;

interface AdminSidebarProps {
  pendingInquiriesCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AdminSidebar({
  pendingInquiriesCount,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const content = (
    <div className="flex h-full flex-col bg-midnight text-ivory">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <Link
          href="/admin"
          onClick={onCloseMobile}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-sm border border-champagne/50 bg-navy text-champagne">
            <Scale className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="font-serif text-sm font-semibold uppercase tracking-[0.14em] text-ivory">
              Rehmat Law
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
              Admin CMS
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-sm p-1.5 text-ivory/70 hover:bg-white/10 hover:text-ivory lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3.5 py-6">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/40">
          Chambers Management
        </p>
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
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-sm px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "border-l-2 border-champagne bg-navy text-champagne"
                      : "text-ivory/75 hover:bg-white/5 hover:text-ivory"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === "/admin/inquiries" && pendingInquiriesCount > 0 && (
                    <span className="rounded-sm bg-champagne px-1.5 py-0.5 font-data text-[10px] font-bold text-midnight">
                      {pendingInquiriesCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer Actions */}
      <div className="space-y-2 border-t border-white/10 p-4">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between rounded-sm border border-white/10 px-3.5 py-2 text-xs font-medium text-ivory/75 transition-colors hover:border-champagne/40 hover:text-champagne"
        >
          <span>View Public Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <form action={adminLogoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-sm px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-red-300 transition-colors hover:bg-red-950/60 hover:text-red-200"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-champagne/20 lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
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
            {content}
          </div>
        </div>
      )}
    </>
  );
}
