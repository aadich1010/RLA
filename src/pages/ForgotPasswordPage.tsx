import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Mail,
  Scale,
  Send,
  Shield,
} from "lucide-react";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations";
import { requestPasswordResetApi } from "@/lib/api/client";
import { usePageMeta } from "@/lib/seo/usePageMeta";
import { cn } from "@/lib/utils/cn";

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialScope =
    searchParams.get("portal") === "member" ? "member" : "admin";

  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  usePageMeta({
    title: "Forgot Password",
    noIndex: true,
  });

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
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
      scope: initialScope,
    },
  });

  const selectedScope = watch("scope");
  const backLoginPath =
    selectedScope === "member" ? "/member/login" : "/admin/login";

  async function onSubmit(values: ForgotPasswordInput) {
    if (lockoutSeconds > 0) return;
    setServerError(null);

    const result = await requestPasswordResetApi({
      email: values.email,
      scope: values.scope,
    });

    if (!result.success) {
      const msg =
        result.error || "Unable to process password reset request right now.";
      setServerError(msg);
      if (result.retryAfterSeconds && result.retryAfterSeconds > 0) {
        setLockoutSeconds(result.retryAfterSeconds);
      }
      toast.error(msg);
      return;
    }

    const msg =
      result.data?.message ||
      "If an active account matches that email address, a secure password reset link (valid for 20 minutes) has been dispatched.";
    setSubmittedMessage(msg);
    toast.success("Password reset request processed.");
  }

  return (
    <main className="flex min-h-[100dvh] flex-col justify-between bg-midnight px-4 py-4 text-ivory sm:px-6 sm:py-5">
      <div className="mx-auto w-full max-w-md shrink-0">
        <Link
          to={backLoginPath}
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
            Account Recovery
          </p>
          <h1 className="font-serif text-2xl font-medium leading-tight text-ivory">
            Reset Your Password
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-ivory/70">
            Enter your authorized account username or email address to receive a
            single-use 20-minute password reset link.
          </p>
        </div>

        <div className="rounded-sm border border-champagne/30 bg-white p-5 text-midnight shadow-editorial-lg sm:p-6">
          {submittedMessage ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="font-serif text-lg font-medium text-midnight">
                Check Your Email Inbox
              </h2>
              <p className="text-xs leading-relaxed text-mutedslate">
                {submittedMessage}
              </p>
              <p className="text-[11px] text-mutedslate">
                Did not receive an email? Check your spam folder or wait a few
                minutes before requesting another link.
              </p>
              <div className="pt-2">
                <Link
                  to={backLoginPath}
                  className="btn-navy w-full justify-center py-2.5"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              {/* Portal selector */}
              <div>
                <span className="form-label mb-1.5 block text-[11px]">
                  Account Portal
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: "admin", label: "Counsel Portal" },
                      { value: "member", label: "DevOps Editor" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue("scope", opt.value)}
                      className={cn(
                        "rounded-sm border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors",
                        selectedScope === opt.value
                          ? "border-midnight bg-midnight text-champagne"
                          : "border-midnight/15 bg-ivory text-midnight hover:border-champagne"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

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
                  htmlFor="forgot-email"
                  className="form-label mb-1 text-[11px]"
                >
                  Username or Registered Email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedslate"
                    aria-hidden="true"
                  />
                  <input
                    id="forgot-email"
                    type="text"
                    autoComplete="username"
                    placeholder="superadmin or counsel@rehmatlaw.pk"
                    className="form-input py-2 pl-9"
                    aria-invalid={Boolean(errors.email)}
                    {...register("email")}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-800">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || lockoutSeconds > 0}
                className="btn-navy w-full justify-center py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5 text-champagne" />
                {lockoutSeconds > 0
                  ? `Locked (${formatCountdown(lockoutSeconds)})`
                  : isSubmitting
                    ? "Sending Reset Link..."
                    : "Send Password Reset Link"}
              </button>
            </form>
          )}

          <div className="mt-4 flex items-start gap-2 border-t border-midnight/10 pt-3 text-[10.5px] leading-snug text-mutedslate">
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
            <p>
              Reset links are cryptographically signed, expire automatically
              after 20 minutes, and immediately sign out all active sessions
              once used.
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
