import type { ReactNode } from "react";
import { Scale } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-sm border border-dashed border-midnight/20 bg-white px-6 py-16 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-sm border border-champagne/35 bg-ivory text-champagne">
        {icon ?? <Scale className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="font-serif text-xl font-medium text-midnight">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-mutedslate">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
