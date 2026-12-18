import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Scale } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { usePageMeta } from "@/lib/seo/usePageMeta";

export function AdminProtectedLayout() {
  const { admin, pendingInquiriesCount, loading } = useAdminAuth();
  const location = useLocation();

  usePageMeta({
    title: "Chambers Admin CMS",
    noIndex: true,
  });

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory text-midnight">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-champagne/60 bg-midnight text-champagne">
          <Scale className="h-5 w-5 animate-pulse" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedslate">
          Verifying Counsel Portal Session...
        </p>
      </div>
    );
  }

  if (!admin) {
    const dest = `${location.pathname}${location.search}`;
    const target =
      dest && dest !== "/admin"
        ? `/admin/login?redirectTo=${encodeURIComponent(dest)}`
        : "/admin/login";
    return <Navigate to={target} replace />;
  }

  return (
    <AdminShell
      adminName={admin.full_name}
      adminEmail={admin.email}
      adminRole={admin.role}
      pendingInquiriesCount={pendingInquiriesCount}
    >
      <Outlet />
    </AdminShell>
  );
}
