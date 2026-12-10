import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Scale, ArrowLeft, Shield } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAuthenticatedAdmin } from "@/lib/auth/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administrator Sign In",
  robots: { index: false, follow: false },
};

interface AdminLoginPageProps {
  searchParams: Promise<{ redirectTo?: string; error?: string }>;
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const existingAdmin = await getAuthenticatedAdmin();
  if (existingAdmin) {
    redirect("/admin");
  }

  const params = await searchParams;

  return (
    <main className="flex h-[100dvh] flex-col justify-between overflow-y-auto bg-midnight px-4 py-2.5 text-ivory sm:px-6 sm:py-3">
      <div className="mx-auto w-full max-w-md shrink-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ivory/65 transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Website
        </Link>
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-1">
        <div className="mb-2.5 text-center">
          <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-sm border border-champagne/50 bg-navy text-champagne">
            <Scale className="h-4 w-4" />
          </div>
          <p className="editorial-kicker mb-0.5 justify-center text-[10px]">
            Restricted Access
          </p>
          <h1 className="font-serif text-2xl font-medium leading-tight text-ivory">
            Rehmat Law Associates
          </h1>
          <p className="mt-0.5 text-xs text-ivory/65">
            Chambers CMS &amp; Case Management Portal
          </p>
        </div>

        <div className="rounded-sm border border-champagne/25 bg-white p-4 text-midnight shadow-editorial-lg sm:p-5">
          <AdminLoginForm
            redirectTo={params.redirectTo}
            initialError={params.error}
          />
          <div className="mt-3 flex items-start gap-2 border-t border-midnight/10 pt-2.5 text-[10.5px] leading-snug text-mutedslate">
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
            <p>
              Protected by Supabase Authentication and strict server-side
              role verification (<code className="font-data">admin_users</code>).
              Unauthorized login attempts are rejected automatically.
            </p>
          </div>
        </div>
      </div>

      <p className="shrink-0 text-center text-[11px] text-ivory/40">
        &copy; {new Date().getFullYear()} Rehmat Law Associates &bull; Lahore,
        Pakistan
      </p>
    </main>
  );
}
