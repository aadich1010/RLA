import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Menu, ChevronDown, LogOut, Settings, Shield } from "lucide-react";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import type { AdminRole } from "@/types";

const ROUTE_TITLES: Record<string, string> = {
  "/admin": "Executive Overview",
  "/admin/inquiries": "Client Consultation Inquiries",
  "/admin/rla-cases": "RLA Cases — Rehmat Law Associates",
  "/admin/tracker": "Court Case Tracker CMS",
  "/admin/downloads": "Legal Drafts & Templates Library",
  "/admin/videos": "Legal Insights Video Library",
  "/admin/gallery": "Chambers Photo Gallery CMS",
  "/admin/cooperative-societies": "Cooperative Societies Directory",
  "/admin/deleted-cases": "Deleted Cases Folder",
  "/admin/settings": "Firm Configuration & SEO Settings",
};

interface AdminTopbarProps {
  adminName: string;
  adminEmail: string;
  adminRole: AdminRole;
  pendingInquiriesCount: number;
  onOpenMobileSidebar: () => void;
}

export function AdminTopbar({
  adminName,
  adminEmail,
  adminRole,
  pendingInquiriesCount,
  onOpenMobileSidebar,
}: AdminTopbarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setMenuOpen(false);
    try {
      await logout();
      navigate("/admin/login", { replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  const pageTitle = ROUTE_TITLES[pathname] ?? "Admin CMS";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-midnight/10 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Toggle admin sidebar"
          className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-midnight/15 text-midnight hover:border-champagne lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-serif text-lg font-semibold text-midnight sm:text-xl">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Pending Inquiries Notification Bell */}
        <Link
          to="/admin/inquiries?status=pending"
          aria-label={`${pendingInquiriesCount} pending client inquiries`}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-sm border border-midnight/10 bg-ivory text-midnight transition-all duration-200 hover:border-champagne hover:bg-champagne/15 hover:text-midnight hover:shadow-[0_0_0_1px_rgba(197,160,89,0.4)]"
        >
          <Bell className="h-4 w-4" />
          {pendingInquiriesCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-champagne px-1 font-data text-[10px] font-bold text-midnight">
              {pendingInquiriesCount > 99 ? "99+" : pendingInquiriesCount}
            </span>
          )}
        </Link>

        {/* Admin Account Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            className="flex items-center gap-2.5 rounded-sm border border-midnight/10 bg-ivory/70 px-3 py-1.5 text-left transition-all duration-200 hover:border-champagne hover:bg-champagne/15 hover:shadow-[0_0_0_1px_rgba(197,160,89,0.35)]"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-midnight text-xs font-semibold text-champagne">
              {adminName.slice(0, 1).toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold leading-tight text-midnight">
                {adminName}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-mutedslate">
                {adminRole.replace("_", " ")}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-mutedslate" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 z-20 mt-2 w-60 rounded-sm border border-midnight/15 bg-white p-2 shadow-editorial-lg">
                <div className="border-b border-midnight/10 px-3 py-2.5">
                  <p className="text-xs font-semibold text-midnight">
                    {adminName}
                  </p>
                  <p className="truncate text-xs text-mutedslate">{adminEmail}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-champagne">
                    <Shield className="h-3 w-3" />
                    Authorized {adminRole.replace("_", " ")}
                  </p>
                </div>
                <div className="py-1">
                  <Link
                    to="/admin/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium text-midnight hover:bg-ivory"
                  >
                    <Settings className="h-3.5 w-3.5 text-mutedslate" />
                    Firm Settings
                  </Link>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {signingOut ? "Signing Out..." : "Sign Out"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
