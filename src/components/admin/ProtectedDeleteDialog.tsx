import { useState } from "react";
import { AlertTriangle, Eye, EyeOff, Lock, ShieldAlert, X } from "lucide-react";
import { verifyAdminPasswordApi } from "@/lib/api/client";

interface ProtectedDeleteDialogProps {
  open: boolean;
  itemTitle: string;
  itemTypeLabel?: string;
  isPermanent?: boolean;
  isLoading?: boolean;
  onConfirmDelete: (verifiedPassword: string) => Promise<void> | void;
  onCancel: () => void;
}

/**
 * 3-Step Protected Delete Workflow:
 * Step 1: Initial Warning Message
 * Step 2: Admin Password Verification (verified server-side via PHP PDO Auth)
 * Step 3: Final Warning Confirmation -> Moves record to Deleted Cases folder
 *         (or permanently purges when isPermanent = true).
 */
export function ProtectedDeleteDialog(props: ProtectedDeleteDialogProps) {
  if (!props.open) return null;
  return (
    <ProtectedDeleteDialogBody
      key={`${props.itemTitle}-${props.isPermanent ? "perm" : "archive"}`}
      {...props}
    />
  );
}

function ProtectedDeleteDialogBody({
  itemTitle,
  itemTypeLabel = "case",
  isPermanent = false,
  isLoading = false,
  onConfirmDelete,
  onCancel,
}: ProtectedDeleteDialogProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function handleVerifyPassword(e: React.FormEvent) {
    e.preventDefault();
    if (verifying || isLoading) return;
    if (!password.trim()) {
      setPasswordError("Please enter your administrator password.");
      return;
    }

    setVerifying(true);
    setPasswordError(null);
    try {
      const res = await verifyAdminPasswordApi(password);
      if (!res.success) {
        setPasswordError(res.error || "Incorrect administrator password.");
        return;
      }
      setStep(3);
    } finally {
      setVerifying(false);
    }
  }

  async function handleFinalConfirm() {
    if (verifying || isLoading) return;
    await onConfirmDelete(password);
  }

  const busy = verifying || isLoading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="protected-delete-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-sm border border-midnight/15 bg-white shadow-editorial-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-midnight/10 bg-midnight px-5 py-4 text-ivory">
          <div className="flex items-center gap-2.5">
            {step === 2 ? (
              <Lock className="h-4 w-4 text-champagne" aria-hidden="true" />
            ) : step === 3 ? (
              <ShieldAlert className="h-4 w-4 text-red-400" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
            )}
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
              Step {step} of 3 — Protected Delete
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close delete dialog"
            className="rounded-sm p-1 text-ivory/75 hover:bg-white/10 hover:text-ivory"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-3 gap-1 bg-ivory px-5 py-2.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={
                s <= step
                  ? "h-1 rounded-full bg-red-700 transition-all"
                  : "h-1 rounded-full bg-midnight/15 transition-all"
              }
            />
          ))}
        </div>

        <div className="p-6">
          {/* STEP 1: FIRST WARNING */}
          {step === 1 && (
            <div>
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-amber-500/40 bg-amber-50 text-amber-800">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="protected-delete-title"
                    className="font-serif text-lg font-medium text-midnight"
                  >
                    Warning: Delete {itemTypeLabel}?
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-mutedslate">
                    You are about to delete{" "}
                    <strong className="text-midnight">&ldquo;{itemTitle}&rdquo;</strong>.{" "}
                    {isPermanent
                      ? "This will permanently remove the record and any attached PDF file from the Deleted Cases folder."
                      : "This will remove the record from the active list and move it to the separate Deleted Cases folder."}
                  </p>
                  <p className="mt-2.5 text-xs font-medium text-amber-900">
                    Administrator password verification will be required in the next step.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  onClick={onCancel}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center rounded-sm bg-red-800 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-all hover:bg-red-900"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ADMIN PASSWORD CHECK */}
          {step === 2 && (
            <form onSubmit={handleVerifyPassword}>
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-champagne/50 bg-ivory text-midnight">
                  <Lock className="h-5 w-5 text-champagne" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="protected-delete-title"
                    className="font-serif text-lg font-medium text-midnight"
                  >
                    Admin Password Required
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-mutedslate">
                    Enter your administrator login password to authorize deleting{" "}
                    <strong className="text-midnight">&ldquo;{itemTitle}&rdquo;</strong>.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="delete-admin-password" className="form-label">
                  Administrator Password
                </label>
                <div className="relative">
                  <input
                    id="delete-admin-password"
                    type={showPassword ? "text" : "password"}
                    autoFocus
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                    }}
                    placeholder="Enter your admin password"
                    className="form-input pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1.5 text-mutedslate hover:text-midnight"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p className="mt-2 text-xs font-medium text-red-800">
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onCancel}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-navy px-5 py-2 text-[11px]"
                >
                  {verifying ? "Verifying..." : "Verify Password"}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: FINAL WARNING */}
          {step === 3 && (
            <div>
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-red-300 bg-red-50 text-red-800">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="protected-delete-title"
                    className="font-serif text-lg font-medium text-red-900"
                  >
                    Final Warning — Confirm Deletion
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-mutedslate">
                    Administrator password verified. Are you <strong>100% sure</strong>{" "}
                    you want to delete{" "}
                    <strong className="text-midnight">&ldquo;{itemTitle}&rdquo;</strong>?
                  </p>
                  <div className="mt-3 rounded-sm border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-red-900">
                    {isPermanent
                      ? "This action is irreversible. The record and attached PDF will be permanently purged."
                      : "Once confirmed, this record will be removed from the active list and stored inside the Deleted Cases folder."}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-midnight/10 pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onCancel}
                  className="btn-outline-navy px-4 py-2 text-[11px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleFinalConfirm}
                  className="inline-flex items-center justify-center rounded-sm bg-red-800 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-all hover:bg-red-900 disabled:opacity-50"
                >
                  {isLoading
                    ? "Deleting..."
                    : isPermanent
                      ? "Permanently Delete"
                      : "Confirm Delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
