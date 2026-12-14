"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Pencil, Sparkles, UserCheck } from "lucide-react";
import { memberLoginSchema, type MemberLoginInput } from "@/lib/validations";
import {
  activateExistingEditorSessionAction,
  memberLoginAction,
} from "@/actions/member";

interface MemberLoginFormProps {
  redirectTo?: string;
  existingEditor?: {
    fullName: string;
    email: string;
    role: string;
  } | null;
}

export function MemberLoginForm({
  redirectTo,
  existingEditor,
}: MemberLoginFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [launchingExisting, setLaunchingExisting] = useState(false);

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
      const result = await activateExistingEditorSessionAction(redirectTo);
      if (!result.success) {
        const msg = result.error || "Unable to launch live editor.";
        setServerError(msg);
        toast.error(msg);
        return;
      }
      toast.success("Live Website Editor enabled.");
      router.replace(result.data?.redirectUrl || "/");
      router.refresh();
    } finally {
      setLaunchingExisting(false);
    }
  }

  async function onSubmit(values: MemberLoginInput) {
    setServerError(null);
    const result = await memberLoginAction({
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

    toast.success("Signed in — Live Website Editor is now active.");
    router.replace(result.data?.redirectUrl || "/");
    router.refresh();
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
            <span>{serverError}</span>
          </div>
        )}

        <div>
          <label htmlFor="member-email" className="form-label mb-1 text-[11px]">
            Member Username or Email
          </label>
          <input
            id="member-email"
            type="text"
            autoComplete="username"
            placeholder="member or superadmin@rehmatlaw.pk"
            className="form-input py-2"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-800">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="member-password"
            className="form-label mb-1 text-[11px]"
          >
            Password
          </label>
          <input
            id="member-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className="form-input py-2"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password && (
            <p className="mt-1 text-xs text-red-800">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-navy w-full justify-center py-2.5"
        >
          <Pencil className="h-3.5 w-3.5 text-champagne" />
          {isSubmitting
            ? "Verifying Member Access..."
            : "Sign In & Edit Live Website"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
