import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { adminLoginSchema, type AdminLoginInput } from "@/lib/validations";
import { adminLoginApi } from "@/lib/api/client";
import { useAdminAuth } from "@/contexts/AdminAuthContext";

interface AdminLoginFormProps {
  redirectTo?: string;
  initialError?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized:
    "Administrator authorization is required to view that page. Please sign in with an authorized account.",
  db_unconfigured:
    "Authentication service is temporarily unavailable. Please contact the system administrator.",
};

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AdminLoginForm({
  redirectTo,
  initialError,
}: AdminLoginFormProps) {
  const navigate = useNavigate();
  const { refreshAuth } = useAdminAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [serverError, setServerError] = useState<string | null>(
    initialError ? ERROR_MESSAGES[initialError] ?? null : null
  );

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: AdminLoginInput) {
    if (lockoutSeconds > 0) return;
    setServerError(null);
    const result = await adminLoginApi({
      email: values.email,
      password: values.password,
      redirectTo,
    });

    if (!result.success) {
      const msg = result.error || "Sign in failed. Verify your credentials.";
      setServerError(msg);
      if (result.retryAfterSeconds && result.retryAfterSeconds > 0) {
        setLockoutSeconds(result.retryAfterSeconds);
      }
      toast.error(msg);
      return;
    }

    await refreshAuth();
    toast.success("Authenticated as authorized administrator.");
    if (result.data?.weakPasswordWarning) {
      toast.warning(
        "Security Recommendation: Your current password does not meet enterprise complexity rules. Please update it in Admin Settings.",
        { duration: 8000 }
      );
    }
    navigate(result.data?.redirectUrl || "/admin", { replace: true });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-sm border border-red-900/25 bg-red-50 p-2.5 text-[11px] leading-snug text-red-900"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div className="space-y-1">
            <p>{serverError}</p>
            {lockoutSeconds > 0 && (
              <p className="inline-flex items-center gap-1 font-data font-semibold">
                <Clock className="h-3 w-3" />
                Account unlock in {formatCountdown(lockoutSeconds)}
              </p>
            )}
          </div>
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
          placeholder="Superadmin or counsel@rehmatlaw.pk"
          className="form-input py-2"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && (
          <p className="mt-1 text-xs text-red-800">{errors.email.message}</p>
        )}
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label
            htmlFor="admin-password"
            className="form-label mb-0 text-[11px]"
          >
            Password
          </label>
          <Link
            to="/forgot-password?portal=admin"
            className="text-[11px] font-medium text-midnight/75 underline decoration-champagne/70 underline-offset-2 transition-colors hover:text-champagne"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter administrator password"
            className="form-input py-2 pr-10"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="mt-1 text-xs text-red-800">{errors.password.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting || lockoutSeconds > 0}
        className="btn-navy w-full justify-center py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Lock className="h-4 w-4 text-champagne" />
        {lockoutSeconds > 0
          ? `Temporarily Locked (${formatCountdown(lockoutSeconds)})`
          : isSubmitting
            ? "Verifying Credentials..."
            : "Sign In to Admin CMS"}
        {lockoutSeconds === 0 && <ArrowRight className="h-4 w-4" />}
      </button>
    </form>
  );
}
