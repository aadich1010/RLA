import { CardGridSkeleton, SkeletonBlock } from "@/components/ui/LoadingSkeleton";

export default function VideosLoading() {
  return (
    <div className="bg-ivory">
      <div className="bg-midnight pb-10 pt-28">
        <div className="container space-y-4">
          <SkeletonBlock className="h-4 w-36 bg-white/10" />
          <SkeletonBlock className="h-10 w-2/3 bg-white/10" />
          <SkeletonBlock className="h-5 w-1/2 bg-white/10" />
        </div>
      </div>
      <div className="container py-16">
        <CardGridSkeleton count={6} />
      </div>
    </div>
  );
}
