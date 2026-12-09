import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin CMS",
    template: "%s | Admin CMS — Rehmat Law Associates",
  },
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Independent server-side admin verification on every protected admin render
  const session = await requireAdminPage();

  let pendingCount = 0;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { count } = await supabase
      .from("inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    pendingCount = count ?? 0;
  }

  return (
    <AdminShell
      adminName={session.admin.full_name}
      adminEmail={session.email}
      adminRole={session.admin.role}
      pendingInquiriesCount={pendingCount}
    >
      {children}
    </AdminShell>
  );
}
