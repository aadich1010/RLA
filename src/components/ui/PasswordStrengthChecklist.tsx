import { Check, Circle } from "lucide-react";
import { getPasswordStrengthChecks } from "@/lib/validations";
import { cn } from "@/lib/utils/cn";

interface PasswordStrengthChecklistProps {
  password: string;
}

export function PasswordStrengthChecklist({
  password,
}: PasswordStrengthChecklistProps) {
  const checks = getPasswordStrengthChecks(password);
  const passedCount = checks.filter((c) => c.passed).length;

  const strengthLabel =
    password.length === 0
      ? "Enter a strong password"
      : passedCount <= 2
        ? "Weak"
        : passedCount <= 4
          ? "Fair"
          : "Strong";

  const barColor =
    passedCount <= 2
      ? "bg-red-600"
      : passedCount <= 4
        ? "bg-amber-500"
        : "bg-emerald-600";

  return (
    <div className="rounded-sm border border-midnight/12 bg-ivory/75 p-3">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-semibold uppercase tracking-[0.12em] text-midnight/80">
          Password Strength
        </span>
        <span
          className={cn(
            "font-semibold",
            password.length === 0
              ? "text-mutedslate"
              : passedCount === 5
                ? "text-emerald-800"
                : passedCount >= 3
                  ? "text-amber-800"
                  : "text-red-800"
          )}
        >
          {strengthLabel}
        </span>
      </div>

      <div className="mb-2.5 grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              password.length > 0 && idx <= passedCount
                ? barColor
                : "bg-midnight/10"
            )}
          />
        ))}
      </div>

      <ul className="grid gap-1 sm:grid-cols-2">
        {checks.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex items-center gap-1.5 text-[11px] leading-snug",
              item.passed ? "font-medium text-emerald-900" : "text-mutedslate"
            )}
          >
            {item.passed ? (
              <Check className="h-3 w-3 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <Circle className="h-2.5 w-2.5 shrink-0 text-midnight/25" aria-hidden="true" />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
