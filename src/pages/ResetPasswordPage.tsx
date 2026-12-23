import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Scale,
  ShieldAlert,
} from "lucide-react";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/validations";
import {
  completePasswordResetApi,
  verifyResetTokenApi,
} from "@/lib/api/client";
import { PasswordStrengthChecklist } from "@/components/ui/PasswordStrengthChecklist";
import { usePageMeta } from "@/lib/seo/usePageMeta";

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") ?? "").trim();
  const portalHint =
    searchParams.get("portal") === "member" ? "member" : "admin";

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [resolvedScope, setResolvedScope] = useState<"admin" | "member">(
    portalHint
  );

  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [completedRedirect, setCompletedRedirect] = useState<string | null>(
    null
  );

  usePageMeta({
    title: "Set New Password",
    noIndex: true,
  });

  useEffect(() => {
    let cancelled = false;
    async function checkToken() {
      if (!token) {
        setTokenValid(false);
        setTokenError(
          "No password reset token was provided. Please request a new reset link."
        );
        setVerifying(false);
        return;
      }

      const res = await verifyResetTokenApi(token);
      if (cancelled) return;

      if (res.valid) {
        setTokenValid(true);
        setMaskedEmail(res.maskedEmail ?? null);
        if (res.scope === "admin" || res.scope === "member") {
          setResolvedScope(res.scope);
        }
      } else {
        setTokenValid(false);
        setTokenError(
          res.error || "This password reset link is invalid or has expired."
        );
      }
      setVerifying(false);
    }

    void checkToken();
    return () => {
      cancelled = true;
    };
  }, [token]);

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
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const watchedPassword = watch("newPassword") ?? "";
  const loginPath =
    resolvedScope === "member" ? "/member/login" : "/admin/login";

  async function onSubmit(values: ResetPasswordInput) {
    if (lockoutSeconds > 0 || !token) return;
    setServerError(null);

    const res = await completePasswordResetApi({
      token,
      newPassword: values.newPassword,
      confirmPassword: values.confirmPassword,
    });

    if (!res.success) {
      const msg = res.error || "Unable to complete password reset.";
      setServerError(msg);
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setLockoutSeconds(res.retryAfterSeconds);
      }
      toast.error(msg);
      return;
    }

    const nextUrl = res.data?.redirectUrl || loginPath;
    setCompletedRedirect(nextUrl);
    toast.success(
      res.data?.message ||
        "Password reset successfully. Please sign in with your new password."
    );
  }

  return (
    <main className="flex min-h-[100dvh] flex-col justify-between bg-midnight px-4 py-4 text-ivory sm:px-6 sm:py-5">
      <div className="mx-auto w-full max-w-md shrink-0">
        <Link
          to={loginPath}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ivory/65 transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-4">
        <div className="mb-4 text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-sm border border-champagne/55 bg-navy text-champagne">
            <Scale className="h-5 w-5" />
          </div>
          <p className="editorial-kicker mb-1 justify-center text-[10px]">
            Credential Recovery
          </p>
          <h1 className="font-serif text-2xl font-medium leading-tight text-ivory">
            Set a New Strong Password
          </h1>
          {maskedEmail && tokenValid && !completedRedirect && (
            <p className="mt-1 text-xs text-ivory/75">
              Account:{" "}
              <span className="font-data text-champagne">{maskedEmail}</span>
            </p>
          )}
        </div>

        <div className="rounded-sm border border-champagne/30 bg-white p-5 text-midnight shadow-editorial-lg sm:p-6">
          {verifying ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-champagne" />
              <p className="text-xs font-medium text-mutedslate">
                Verifying secure password reset link...
              </p>
            </div>
          ) : completedRedirect ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="font-serif text-lg font-medium text-midnight">
                Password Updated Successfully
              </h2>
              <p className="text-xs leading-relaxed text-mutedslate">
                Your new password is active and all previous sessions have been
                revoked. You can now sign in safely.
              </p>
              <button
                type="button"
                onClick={() => navigate(completedRedirect, { replace: true })}
                className="btn-navy w-full justify-center py-2.5"
              >
                Proceed to Sign In
              </button>
            </div>
          ) : !tokenValid ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-700">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="font-serif text-lg font-medium text-midnight">
                Reset Link Invalid or Expired
              </h2>
              <p className="text-xs leading-relaxed text-mutedslate">
                {tokenError}
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to={`/forgot-password?portal=${resolvedScope}`}
                  className="btn-navy w-full justify-center py-2.5"
                >
                  Request a New Reset Link
                </Link>
                <Link
                  to={loginPath}
                  className="btn-outline-navy w-full justify-center py-2"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-3.5"
            >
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
                        Retry available in {formatCountdown(lockoutSeconds)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="form-label mb-1 text-[11px]"
                >
                  New Strong Password
                </label>
                <div className="relative">
                  <input
                    id="reset-new-password"
                    type={showNew ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    className="form-input py-2 pr-10"
                    aria-invalid={Boolean(errors.newPassword)}
                    {...register("newPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label={showNew ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
                  >
                    {showNew ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="mt-1 text-xs text-red-800">
                    {errors.newPassword.message}
                  </p>
                )}
              </div>

              <PasswordStrengthChecklist password={watchedPassword} />

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="form-label mb-1 text-[11px]"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    className="form-input py-2 pr-10"
                    aria-invalid={Boolean(errors.confirmPassword)}
                    {...register("confirmPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-800">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || lockoutSeconds > 0}
                className="btn-navy w-full justify-center py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4 text-champagne" />
                {lockoutSeconds > 0
                  ? `Locked (${formatCountdown(lockoutSeconds)})`
                  : isSubmitting
                    ? "Updating Password..."
                    : "Save New Password"}
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="shrink-0 text-center text-[11px] text-ivory/40">
        &copy; {new Date().getFullYear()} Rehmat Law Associates &bull; Lahore,
        Pakistan
      </p>
    </main>
  );
}
