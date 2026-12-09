import { cn } from "@/lib/utils/cn";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-sm bg-midnight/[0.07]",
        className
      )}
      aria-hidden="true"
    />
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading content"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="surface-card flex flex-col justify-between p-6"
        >
          <div>
            <SkeletonBlock className="mb-4 h-4 w-28" />
            <SkeletonBlock className="mb-3 h-6 w-4/5" />
            <SkeletonBlock className="mb-2 h-4 w-full" />
            <SkeletonBlock className="mb-2 h-4 w-11/12" />
            <SkeletonBlock className="h-4 w-2/3" />
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-midnight/10 pt-4">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="overflow-hidden rounded-sm border border-midnight/10 bg-white"
      role="status"
      aria-label="Loading table rows"
    >
      <div className="border-b border-midnight/10 bg-ivory/70 px-5 py-3.5">
        <SkeletonBlock className="h-4 w-48" />
      </div>
      <div className="divide-y divide-midnight/10">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="w-1/3 space-y-2">
              <SkeletonBlock className="h-4 w-full" />
              <SkeletonBlock className="h-3 w-2/3" />
            </div>
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-6 w-20" />
            <SkeletonBlock className="h-8 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
