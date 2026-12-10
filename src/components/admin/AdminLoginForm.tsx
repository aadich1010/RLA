"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Lock, AlertCircle, ArrowRight } from "lucide-react";
import { adminLoginSchema, type AdminLoginInput } from "@/lib/validations";
import { adminLoginAction } from "@/actions/auth";

interface AdminLoginFormProps {
  redirectTo?: string;
  initialError?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized:
    "Administrator authorization is required to view that page. Please sign in with an authorized account.",
  supabase_unconfigured:
    "Supabase environment variables are not configured yet. Copy .env.local.example to .env.local and add your project credentials.",
};

export function AdminLoginForm({
  redirectTo,
  initialError,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(
    initialError ? ERROR_MESSAGES[initialError] ?? null : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: AdminLoginInput) {
    setServerError(null);
    const result = await adminLoginAction({
      email: values.email,
      password: values.password,
      redirectTo,
    });

    if (!result.success) {
      const msg = result.error || "Sign in failed. Verify your credentials.";
      setServerError(msg);
      toast.error(msg);
      return;
    }

    toast.success("Authenticated as authorized administrator.");
    router.replace(result.data?.redirectUrl || "/admin");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-sm border border-red-900/25 bg-red-50 p-2.5 text-[11px] leading-snug text-red-900"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div>
        <label htmlFor="admin-email" className="form-label mb-1 text-[11px]">
          Username or Administrator Email
        </label>
        <input
          id="admin-email"
          type="text"
          autoComplete="username"
          placeholder="superadmin or counsel@rehmatlaw.pk"
          className="form-input py-2.5"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && (
          <p className="mt-1 text-xs text-red-800">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="admin-password" className="form-label mb-1 text-[11px]">
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter administrator password"
          className="form-input py-2.5"
          aria-invalid={Boolean(errors.password)}
          {...register("password")}
        />
        {errors.password && (
          <p className="mt-1 text-xs text-red-800">{errors.password.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-navy w-full justify-center py-2.5"
      >
        <Lock className="h-4 w-4 text-champagne" />
        {isSubmitting ? "Verifying Credentials..." : "Sign In to Admin CMS"}
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
