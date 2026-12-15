"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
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
  ChevronRight,
  DatabaseBackup,
  CloudDownload,
  CloudUpload,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { adminLogoutAction } from "@/actions/auth";
import { BackupRestoreModal } from "@/components/admin/BackupRestoreModal";
import type {
  BackupFormat,
  BackupPreviewResponse,
  BackupRestoreResponse,
} from "@/lib/backup/types";

export const RLA_DROPDOWN_ITEMS = [
  { label: "RLA Cases", href: "/admin/rla-cases", icon: Briefcase, exact: false },
  { label: "Case Tracker", href: "/admin/tracker", icon: SearchCheck, exact: false },
  { label: "Inquiries", href: "/admin/inquiries", icon: Inbox, exact: false },
  { label: "Legal Videos", href: "/admin/videos", icon: Video, exact: false },
  { label: "Deleted Cases", href: "/admin/deleted-cases", icon: FolderX, exact: false },
] as const;

export const ADMIN_NAV_ITEMS = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
  ...RLA_DROPDOWN_ITEMS,
  { label: "Settings", href: "/admin/settings", icon: Settings, exact: false },
] as const;

type FlyoutKind = "rla" | "backup";

interface FlyoutPosition {
  top: number;
  left: number;
}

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
  const router = useRouter();

  const [openFlyout, setOpenFlyout] = useState<FlyoutKind | null>(null);
  const [flyoutPos, setFlyoutPos] = useState<FlyoutPosition>({ top: 120, left: 266 });

  // Backup export & restore states
  const [downloadingFormat, setDownloadingFormat] = useState<BackupFormat | null>(null);
  const [uploadingFormat, setUploadingFormat] = useState<"json" | "excel" | null>(null);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupPreviewResponse | null>(null);
  const [restoring, setRestoring] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const flyoutRef = useRef<HTMLDivElement | null>(null);

  const isOverviewActive = pathname === "/admin";
  const isRlaSectionActive = RLA_DROPDOWN_ITEMS.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  const isSettingsActive =
    pathname === "/admin/settings" || pathname.startsWith("/admin/settings/");

  // Close open flyout on Escape, window resize, or outside click
  useEffect(() => {
    if (!openFlyout) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenFlyout(null);
      }
    }

    function handleResize() {
      setOpenFlyout(null);
    }

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (flyoutRef.current?.contains(target)) return;
      if (target.closest("[data-sidebar-flyout-trigger='true']")) return;
      setOpenFlyout(null);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [openFlyout]);

  function toggleFlyout(kind: FlyoutKind, triggerEl: HTMLElement) {
    if (openFlyout === kind) {
      setOpenFlyout(null);
      return;
    }

    const rect = triggerEl.getBoundingClientRect();
    const menuWidth = kind === "backup" ? 296 : 244;
    const estimatedHeight = kind === "backup" ? 268 : 292;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    // Position strictly to the RIGHT side of the button; clamp safely inside viewport on narrow mobile screens
    const desiredLeft = rect.right + 10;
    const clampedLeft =
      desiredLeft + menuWidth <= viewportW - 12
        ? desiredLeft
        : Math.max(12, viewportW - menuWidth - 12);

    const clampedTop = Math.max(
      12,
      Math.min(rect.top, viewportH - estimatedHeight - 12)
    );

    setFlyoutPos({ top: clampedTop, left: clampedLeft });
    setOpenFlyout(kind);
  }

  async function handleDownloadBackup(format: BackupFormat) {
    if (downloadingFormat) return;
    setDownloadingFormat(format);

    try {
      const response = await fetch(`/api/admin/backup?format=${format}`, {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errPayload?.error || `Failed to export ${format.toUpperCase()} backup.`
        );
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);
      const ext = format === "excel" ? "xlsx" : format;
      const fallbackDate = new Date().toISOString().slice(0, 10);
      const filename = filenameMatch?.[1] ?? `rla-backup-${fallbackDate}.${ext}`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success(
        `${format === "excel" ? "Excel (.xlsx)" : format.toUpperCase()} backup downloaded.`
      );
      setOpenFlyout(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not download backup."
      );
    } finally {
      setDownloadingFormat(null);
    }
  }

  async function handleBackupFileSelected(
    e: React.ChangeEvent<HTMLInputElement>,
    format: "json" | "excel"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingFormat(format);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", "preview");

      const response = await fetch("/api/admin/backup", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as
        | BackupPreviewResponse
        | { success: false; error?: string };

      if (!response.ok || !payload.success) {
        throw new Error(
          (!payload.success && payload.error) ||
            "Could not read the selected backup file."
        );
      }

      setPendingUploadFile(file);
      setRestorePreview(payload);
      setOpenFlyout(null);
      onCloseMobile();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to parse the selected backup file."
      );
    } finally {
      setUploadingFormat(null);
    }
  }

  async function handleConfirmRestore() {
    if (!pendingUploadFile) return;
    setRestoring(true);

    try {
      const formData = new FormData();
      formData.append("file", pendingUploadFile);
      formData.append("mode", "restore");

      const response = await fetch("/api/admin/backup", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as
        | BackupRestoreResponse
        | { success: false; error?: string };

      if (!response.ok || !payload.success) {
        throw new Error(
          (!payload.success && payload.error) || "Backup restore failed."
        );
      }

      if (payload.warnings.length > 0) {
        toast.warning(
          `Restored ${payload.totalRestored} record(s) with notes: ${payload.warnings[0]}`
        );
      } else {
        toast.success(
          `Backup restored successfully (${payload.totalRestored} record${payload.totalRestored === 1 ? "" : "s"} synced).`
        );
      }

      setPendingUploadFile(null);
      setRestorePreview(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to restore backup."
      );
    } finally {
      setRestoring(false);
    }
  }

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
              onClick={() => {
                setOpenFlyout(null);
                onCloseMobile();
              }}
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
              onClick={() => {
                setOpenFlyout(null);
                onCloseMobile();
              }}
              aria-label="Close sidebar"
              className="rounded-sm p-1.5 text-ivory/70 hover:bg-white/10 hover:text-ivory"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setOpenFlyout(null);
                onToggleCollapse();
              }}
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
            {/* 1. Overview */}
            <li>
              <Link
                href="/admin"
                onClick={() => {
                  setOpenFlyout(null);
                  onCloseMobile();
                }}
                title={isCompact ? "Overview" : undefined}
                aria-label={isCompact ? "Overview" : undefined}
                aria-current={isOverviewActive ? "page" : undefined}
                className={cn(
                  "relative flex items-center rounded-sm py-2.5 text-sm font-medium transition-all duration-200",
                  isCompact ? "justify-center px-2" : "justify-between px-3.5",
                  isOverviewActive
                    ? "border-l-2 border-champagne bg-navy text-champagne shadow-[inset_0_0_0_1px_rgba(197,160,89,0.2)]"
                    : "border-l-2 border-transparent text-ivory/75 hover:border-champagne/80 hover:bg-navy/90 hover:text-champagne hover:shadow-[inset_0_0_0_1px_rgba(197,160,89,0.18)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!isCompact && <span>Overview</span>}
                </span>
              </Link>
            </li>

            {/* 2. RLA (Opens Right-Side Flyout Dropdown with 5 Chambers Pages) */}
            <li>
              <button
                type="button"
                data-sidebar-flyout-trigger="true"
                onClick={(e) => toggleFlyout("rla", e.currentTarget)}
                aria-expanded={openFlyout === "rla"}
                aria-haspopup="menu"
                title={isCompact ? "RLA" : undefined}
                aria-label={isCompact ? "RLA menu" : undefined}
                className={cn(
                  "relative flex w-full items-center rounded-sm py-2.5 text-sm font-medium transition-all duration-200",
                  isCompact ? "justify-center px-2" : "justify-between px-3.5",
                  isRlaSectionActive || openFlyout === "rla"
                    ? "border-l-2 border-champagne bg-navy text-champagne shadow-[inset_0_0_0_1px_rgba(197,160,89,0.2)]"
                    : "border-l-2 border-transparent text-ivory/75 hover:border-champagne/80 hover:bg-navy/90 hover:text-champagne hover:shadow-[inset_0_0_0_1px_rgba(197,160,89,0.18)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!isCompact && <span>RLA</span>}
                </span>

                {!isCompact ? (
                  <span className="flex items-center gap-1.5">
                    {pendingInquiriesCount > 0 && (
                      <span className="rounded-sm bg-champagne px-1.5 py-0.5 font-data text-[10px] font-bold text-midnight">
                        {pendingInquiriesCount}
                      </span>
                    )}
                    <ChevronRight
                      className={cn(
                        "h-4 w-4 shrink-0 transition-transform duration-200",
                        openFlyout === "rla"
                          ? "translate-x-0.5 text-champagne"
                          : "text-ivory/50"
                      )}
                      aria-hidden="true"
                    />
                  </span>
                ) : (
                  pendingInquiriesCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-champagne"
                    />
                  )
                )}
              </button>
            </li>

            {/* 3. Backup (Opens Right-Side Flyout Dropdown with JSON, Excel, PDF + Cloud Download/Upload Pills) */}
            <li>
              <button
                type="button"
                data-sidebar-flyout-trigger="true"
                onClick={(e) => toggleFlyout("backup", e.currentTarget)}
                aria-expanded={openFlyout === "backup"}
                aria-haspopup="menu"
                title={isCompact ? "Backup" : undefined}
                aria-label={isCompact ? "Backup menu" : undefined}
                className={cn(
                  "relative flex w-full items-center rounded-sm py-2.5 text-sm font-medium transition-all duration-200",
                  isCompact ? "justify-center px-2" : "justify-between px-3.5",
                  openFlyout === "backup"
                    ? "border-l-2 border-champagne bg-navy text-champagne shadow-[inset_0_0_0_1px_rgba(197,160,89,0.2)]"
                    : "border-l-2 border-transparent text-ivory/75 hover:border-champagne/80 hover:bg-navy/90 hover:text-champagne hover:shadow-[inset_0_0_0_1px_rgba(197,160,89,0.18)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <DatabaseBackup className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!isCompact && <span>Backup</span>}
                </span>

                {!isCompact && (
                  <ChevronRight
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-200",
                      openFlyout === "backup"
                        ? "translate-x-0.5 text-champagne"
                        : "text-ivory/50"
                    )}
                    aria-hidden="true"
                  />
                )}
              </button>
            </li>

            {/* 4. Settings */}
            <li>
              <Link
                href="/admin/settings"
                onClick={() => {
                  setOpenFlyout(null);
                  onCloseMobile();
                }}
                title={isCompact ? "Settings" : undefined}
                aria-label={isCompact ? "Settings" : undefined}
                aria-current={isSettingsActive ? "page" : undefined}
                className={cn(
                  "relative flex items-center rounded-sm py-2.5 text-sm font-medium transition-all duration-200",
                  isCompact ? "justify-center px-2" : "justify-between px-3.5",
                  isSettingsActive
                    ? "border-l-2 border-champagne bg-navy text-champagne shadow-[inset_0_0_0_1px_rgba(197,160,89,0.2)]"
                    : "border-l-2 border-transparent text-ivory/75 hover:border-champagne/80 hover:bg-navy/90 hover:text-champagne hover:shadow-[inset_0_0_0_1px_rgba(197,160,89,0.18)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!isCompact && <span>Settings</span>}
                </span>
              </Link>
            </li>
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
      {/* Hidden File Inputs for JSON & Excel Backup Upload/Restore */}
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        onChange={(e) => handleBackupFileSelected(e, "json")}
        className="sr-only"
        aria-hidden="true"
      />
      <input
        ref={excelInputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={(e) => handleBackupFileSelected(e, "excel")}
        className="sr-only"
        aria-hidden="true"
      />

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
            onClick={() => {
              setOpenFlyout(null);
              onCloseMobile();
            }}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {renderContent(false, true)}
          </div>
        </div>
      )}

      {/* Right-Side Flyout Dropdown Panel (RLA or Backup — strictly opens to the RIGHT, never downward) */}
      {openFlyout === "rla" && (
        <div
          ref={flyoutRef}
          role="menu"
          aria-label="RLA navigation menu"
          style={{ top: flyoutPos.top, left: flyoutPos.left }}
          className="fixed z-[65] w-[244px] rounded-sm border border-champagne/35 bg-midnight/98 p-2 text-ivory shadow-[0_20px_50px_-12px_rgba(4,9,24,0.85)] backdrop-blur-md"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-white/10 px-2.5 pb-2 pt-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
              RLA Chambers
            </span>
            <button
              type="button"
              onClick={() => setOpenFlyout(null)}
              aria-label="Close RLA menu"
              className="rounded-sm p-0.5 text-ivory/50 hover:bg-white/10 hover:text-ivory"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <ul className="space-y-1">
            {RLA_DROPDOWN_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    role="menuitem"
                    onClick={() => {
                      setOpenFlyout(null);
                      onCloseMobile();
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-sm px-3 py-2.5 text-sm font-medium transition-all duration-150",
                      isActive
                        ? "border-l-2 border-champagne bg-navy text-champagne shadow-[inset_0_0_0_1px_rgba(197,160,89,0.25)]"
                        : "border-l-2 border-transparent text-ivory/80 hover:border-champagne/80 hover:bg-navy/90 hover:text-champagne"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.href === "/admin/inquiries" &&
                      pendingInquiriesCount > 0 && (
                        <span className="rounded-sm bg-champagne px-1.5 py-0.5 font-data text-[10px] font-bold text-midnight">
                          {pendingInquiriesCount}
                        </span>
                      )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {openFlyout === "backup" && (
        <div
          ref={flyoutRef}
          role="menu"
          aria-label="Backup export and restore menu"
          style={{ top: flyoutPos.top, left: flyoutPos.left }}
          className="fixed z-[65] w-[296px] rounded-md border border-champagne/35 bg-[#081226]/98 p-3 text-ivory shadow-[0_22px_55px_-12px_rgba(4,9,24,0.9)] backdrop-blur-md"
        >
          {/* Header + Cloud Download / Cloud Upload Legend */}
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2.5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                Backup &amp; Restore
              </p>
              <div className="mt-1 flex items-center gap-3 text-[10px] text-ivory/60">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1CB5FF]" />
                  Download
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#12D88A]" />
                  Upload
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenFlyout(null)}
              aria-label="Close Backup menu"
              className="rounded-sm p-1 text-ivory/50 hover:bg-white/10 hover:text-ivory"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 3 Backup Formats: JSON, Excel, PDF with Blue Download & Green Upload Cloud Pills */}
          <div className="space-y-2">
            {/* JSON Row */}
            <div className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-navy/60 px-3 py-2.5 transition-colors hover:border-champagne/40 hover:bg-navy/90">
              <button
                type="button"
                disabled={downloadingFormat !== null}
                onClick={() => handleDownloadBackup("json")}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:opacity-60"
              >
                <FileJson className="h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight text-ivory">
                    JSON
                  </p>
                  <p className="text-[10px] text-ivory/55">Full Data Backup</p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={downloadingFormat !== null}
                  onClick={() => handleDownloadBackup("json")}
                  title="Download JSON Backup"
                  aria-label="Download JSON Backup"
                  className="inline-flex h-8 w-12 items-center justify-center rounded-full border border-[#0EA5E9]/50 bg-[#0A2A3F] text-[#1CB5FF] transition-all duration-200 hover:border-[#38BDF8] hover:bg-[#0D3A57] hover:shadow-[0_0_12px_rgba(28,181,255,0.35)] disabled:opacity-50"
                >
                  {downloadingFormat === "json" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudDownload className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={uploadingFormat !== null}
                  onClick={() => jsonInputRef.current?.click()}
                  title="Upload / Restore JSON Backup"
                  aria-label="Upload JSON Backup"
                  className="inline-flex h-8 w-12 items-center justify-center rounded-full border border-[#10B981]/50 bg-[#0A2F26] text-[#12D88A] transition-all duration-200 hover:border-[#34D399] hover:bg-[#0E4034] hover:shadow-[0_0_12px_rgba(18,216,138,0.35)] disabled:opacity-50"
                >
                  {uploadingFormat === "json" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Excel Row */}
            <div className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-navy/60 px-3 py-2.5 transition-colors hover:border-champagne/40 hover:bg-navy/90">
              <button
                type="button"
                disabled={downloadingFormat !== null}
                onClick={() => handleDownloadBackup("excel")}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:opacity-60"
              >
                <FileSpreadsheet
                  className="h-4 w-4 shrink-0 text-champagne"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight text-ivory">
                    Excel
                  </p>
                  <p className="text-[10px] text-ivory/55">.xlsx Workbook</p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={downloadingFormat !== null}
                  onClick={() => handleDownloadBackup("excel")}
                  title="Download Excel Backup (.xlsx)"
                  aria-label="Download Excel Backup"
                  className="inline-flex h-8 w-12 items-center justify-center rounded-full border border-[#0EA5E9]/50 bg-[#0A2A3F] text-[#1CB5FF] transition-all duration-200 hover:border-[#38BDF8] hover:bg-[#0D3A57] hover:shadow-[0_0_12px_rgba(28,181,255,0.35)] disabled:opacity-50"
                >
                  {downloadingFormat === "excel" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudDownload className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={uploadingFormat !== null}
                  onClick={() => excelInputRef.current?.click()}
                  title="Upload / Restore Excel Backup (.xlsx)"
                  aria-label="Upload Excel Backup"
                  className="inline-flex h-8 w-12 items-center justify-center rounded-full border border-[#10B981]/50 bg-[#0A2F26] text-[#12D88A] transition-all duration-200 hover:border-[#34D399] hover:bg-[#0E4034] hover:shadow-[0_0_12px_rgba(18,216,138,0.35)] disabled:opacity-50"
                >
                  {uploadingFormat === "excel" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* PDF Row */}
            <div className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-navy/60 px-3 py-2.5 transition-colors hover:border-champagne/40 hover:bg-navy/90">
              <button
                type="button"
                disabled={downloadingFormat !== null}
                onClick={() => handleDownloadBackup("pdf")}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:opacity-60"
              >
                <FileText className="h-4 w-4 shrink-0 text-champagne" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight text-ivory">
                    PDF
                  </p>
                  <p className="text-[10px] text-ivory/55">Chambers Report</p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={downloadingFormat !== null}
                  onClick={() => handleDownloadBackup("pdf")}
                  title="Download PDF Backup (.pdf)"
                  aria-label="Download PDF Backup"
                  className="inline-flex h-8 w-12 items-center justify-center rounded-full border border-[#0EA5E9]/50 bg-[#0A2A3F] text-[#1CB5FF] transition-all duration-200 hover:border-[#38BDF8] hover:bg-[#0D3A57] hover:shadow-[0_0_12px_rgba(28,181,255,0.35)] disabled:opacity-50"
                >
                  {downloadingFormat === "pdf" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudDownload className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[9px] font-semibold uppercase tracking-wider text-ivory/35"
                >
                  PDF
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Restore Confirmation Modal */}
      <BackupRestoreModal
        preview={restorePreview}
        restoring={restoring}
        onConfirm={handleConfirmRestore}
        onCancel={() => {
          if (restoring) return;
          setPendingUploadFile(null);
          setRestorePreview(null);
        }}
      />
    </>
  );
}
