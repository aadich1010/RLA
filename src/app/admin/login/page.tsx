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
    <main className="flex min-h-screen flex-col justify-between bg-midnight px-4 py-10 text-ivory sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ivory/65 transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Website
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-champagne/50 bg-navy text-champagne">
            <Scale className="h-6 w-6" />
          </div>
          <p className="editorial-kicker justify-center mb-2">
            Restricted Access
          </p>
          <h1 className="font-serif text-3xl font-medium text-ivory">
            Rehmat Law Associates
          </h1>
          <p className="mt-2 text-sm text-ivory/65">
            Chambers CMS &amp; Case Management Portal
          </p>
        </div>

        <div className="rounded-sm border border-champagne/25 bg-white p-7 text-midnight shadow-editorial-lg sm:p-8">
          <AdminLoginForm
            redirectTo={params.redirectTo}
            initialError={params.error}
          />
          <div className="mt-6 flex items-start gap-2.5 border-t border-midnight/10 pt-5 text-xs text-mutedslate">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
            <p>
              Protected by Supabase Authentication and strict server-side
              role verification (<code className="font-data">admin_users</code>).
              Unauthorized login attempts are rejected automatically.
            </p>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-ivory/40">
        &copy; {new Date().getFullYear()} Rehmat Law Associates &bull; Lahore,
        Pakistan
      </p>
    </main>
  );
}
