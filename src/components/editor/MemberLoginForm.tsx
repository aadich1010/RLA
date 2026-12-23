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
  Pencil,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { memberLoginSchema, type MemberLoginInput } from "@/lib/validations";
import {
  activateMemberSessionApi,
  memberLoginApi,
} from "@/lib/api/client";

interface MemberLoginFormProps {
  redirectTo?: string;
  existingEditor?: {
    fullName: string;
    email: string;
    role: string;
  } | null;
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MemberLoginForm({
  redirectTo,
  existingEditor,
}: MemberLoginFormProps) {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [launchingExisting, setLaunchingExisting] = useState(false);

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
  } = useForm<MemberLoginInput>({
    resolver: zodResolver(memberLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function handleLaunchExisting() {
    if (launchingExisting) return;
    setLaunchingExisting(true);
    setServerError(null);
    try {
      const result = await activateMemberSessionApi(redirectTo);
      if (!result.success) {
        const msg = result.error || "Unable to launch live editor.";
        setServerError(msg);
        toast.error(msg);
        return;
      }
      toast.success("Live Website Editor enabled.");
      navigate(result.data?.redirectUrl || "/", { replace: true });
    } finally {
      setLaunchingExisting(false);
    }
  }

  async function onSubmit(values: MemberLoginInput) {
    if (lockoutSeconds > 0) return;
    setServerError(null);
    const result = await memberLoginApi({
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

    toast.success("Signed in — Live Website Editor is now active.");
    if (result.data?.weakPasswordWarning) {
      toast.warning(
        "Security Recommendation: Please rotate your DevOps editor password via Forgot Password to meet strong password standards.",
        { duration: 8000 }
      );
    }
    navigate(result.data?.redirectUrl || "/", { replace: true });
  }

  return (
    <div className="space-y-4">
      {existingEditor && (
        <div className="rounded-sm border border-champagne/45 bg-ivory p-3.5">
          <div className="flex items-start gap-2.5">
            <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-midnight">
                Active Session Detected
              </p>
              <p className="mt-0.5 truncate text-xs text-mutedslate">
                {existingEditor.fullName} ({existingEditor.email})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLaunchExisting()}
            disabled={launchingExisting}
            className="btn-gold mt-3 w-full justify-center py-2.5 text-[11px]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {launchingExisting
              ? "Opening Live Website..."
              : "Open Website in Live Edit Mode"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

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
          <label htmlFor="member-email" className="form-label mb-1 text-[11px]">
            Admin Username or Email
          </label>
          <input
            id="member-email"
            type="text"
            autoComplete="username"
            placeholder="superadmin or superadmin@rehmatlaw.pk"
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
              htmlFor="member-password"
              className="form-label mb-0 text-[11px]"
            >
              Password
            </label>
            <Link
              to="/forgot-password?portal=member"
              className="text-[11px] font-medium text-midnight/75 underline decoration-champagne/70 underline-offset-2 transition-colors hover:text-champagne"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="member-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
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
            <p className="mt-1 text-xs text-red-800">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || lockoutSeconds > 0}
          className="btn-navy w-full justify-center py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Pencil className="h-3.5 w-3.5 text-champagne" />
          {lockoutSeconds > 0
            ? `Temporarily Locked (${formatCountdown(lockoutSeconds)})`
            : isSubmitting
              ? "Verifying Admin Access..."
              : "Sign In & Edit Live Website"}
          {lockoutSeconds === 0 && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
}
