import { cn } from "@/lib/utils/cn";

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  theme?: "light" | "dark";
  className?: string;
}

export function SectionHeading({
  kicker,
  title,
  description,
  align = "left",
  theme = "light",
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isDark = theme === "dark";

  return (
    <div
      className={cn(
        "max-w-3xl",
        isCenter && "mx-auto text-center",
        className
      )}
    >
      {kicker && (
        <p
          className={cn(
            "mb-4 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne",
            isCenter && "justify-center"
          )}
        >
          <span className="h-px w-8 bg-champagne" aria-hidden="true" />
          <span>{kicker}</span>
          {isCenter && (
            <span className="h-px w-8 bg-champagne" aria-hidden="true" />
          )}
        </p>
      )}
      <h2
        className={cn(
          "font-serif text-3xl font-medium leading-[1.18] tracking-tight sm:text-4xl lg:text-[2.65rem]",
          isDark ? "text-ivory" : "text-midnight"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-5 text-base leading-relaxed sm:text-[1.0625rem]",
            isDark ? "text-ivory/75" : "text-mutedslate"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
