"use client";

import { useState, type ReactNode } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";
import type { AdminRole } from "@/types";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  adminRole: AdminRole;
  pendingInquiriesCount: number;
  children: ReactNode;
}

export function AdminShell({
  adminName,
  adminEmail,
  adminRole,
  pendingInquiriesCount,
  children,
}: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-ivory">
      <AdminSidebar
        pendingInquiriesCount={pendingInquiriesCount}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={desktopCollapsed}
        onToggleCollapse={() => setDesktopCollapsed((prev) => !prev)}
      />

      <div className="flex min-w-0 flex-1 flex-col transition-all duration-300">
        <AdminTopbar
          adminName={adminName}
          adminEmail={adminEmail}
          adminRole={adminRole}
          pendingInquiriesCount={pendingInquiriesCount}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
