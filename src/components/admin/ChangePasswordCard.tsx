import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import {
  changePasswordSchema,
  type ChangePasswordInput,
} from "@/lib/validations";
import { changeAdminPasswordApi } from "@/lib/api/client";
import { PasswordStrengthChecklist } from "@/components/ui/PasswordStrengthChecklist";

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ChangePasswordCard() {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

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
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const watchedNewPassword = watch("newPassword") ?? "";

  async function onSubmit(values: ChangePasswordInput) {
    if (lockoutSeconds > 0) return;
    setServerError(null);

    const res = await changeAdminPasswordApi({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });

    if (!res.success) {
      const msg = res.error || "Unable to update administrator password.";
      setServerError(msg);
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setLockoutSeconds(res.retryAfterSeconds);
      }
      toast.error(msg);
      return;
    }

    toast.success(
      res.data?.message ||
        "Administrator password updated successfully. Other active sessions have been signed out."
    );
    reset();
  }

  return (
    <section className="surface-card p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-champagne/40 bg-midnight text-champagne">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium text-midnight">
            Account Security &amp; Password Management
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-mutedslate">
            Rotate your Counsel Portal password using a strong password policy.
            Updating your password immediately invalidates all active sessions on
            other devices.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 max-w-2xl space-y-4"
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-sm border border-red-900/25 bg-red-50 p-3 text-xs text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1">
              <p>{serverError}</p>
              {lockoutSeconds > 0 && (
                <p className="inline-flex items-center gap-1 font-data font-semibold">
                  <Clock className="h-3.5 w-3.5" />
                  Retry available in {formatCountdown(lockoutSeconds)}
                </p>
              )}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="chg-current-pw" className="form-label">
            Current Password *
          </label>
          <div className="relative">
            <input
              id="chg-current-pw"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your current password"
              className="form-input pr-11"
              aria-invalid={Boolean(errors.currentPassword)}
              {...register("currentPassword")}
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
            >
              {showCurrent ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.currentPassword && (
            <p className="mt-1 text-xs text-red-800">
              {errors.currentPassword.message}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="chg-new-pw" className="form-label">
              New Strong Password *
            </label>
            <div className="relative">
              <input
                id="chg-new-pw"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Minimum 8 chars, mixed case + symbol"
                className="form-input pr-11"
                aria-invalid={Boolean(errors.newPassword)}
                {...register("newPassword")}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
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

          <div>
            <label htmlFor="chg-confirm-pw" className="form-label">
              Confirm New Password *
            </label>
            <div className="relative">
              <input
                id="chg-confirm-pw"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                className="form-input pr-11"
                aria-invalid={Boolean(errors.confirmPassword)}
                {...register("confirmPassword")}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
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
        </div>

        <PasswordStrengthChecklist password={watchedNewPassword} />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="inline-flex items-center gap-1.5 text-xs text-mutedslate">
            <ShieldCheck className="h-4 w-4 text-champagne" aria-hidden="true" />
            Protected with strong password hashing &amp; session rotation.
          </p>

          <button
            type="submit"
            disabled={isSubmitting || lockoutSeconds > 0}
            className="btn-navy px-6 py-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4 text-champagne" />
            {lockoutSeconds > 0
              ? `Locked (${formatCountdown(lockoutSeconds)})`
              : isSubmitting
                ? "Updating Password..."
                : "Update Password"}
          </button>
        </div>
      </form>
    </section>
  );
}
