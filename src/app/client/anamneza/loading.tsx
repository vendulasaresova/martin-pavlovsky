import { Skeleton } from "@/design-system/atoms/skeleton";
import { SkeletonLine, SkeletonPage } from "@/components/client/page-skeleton";

export default function AnamnesisLoading() {
  return (
    <SkeletonPage>
      <SkeletonLine className="w-20" />
      <div className="flex flex-col gap-3">
        <SkeletonLine className="w-32" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-1.5 w-full rounded-full" />
      </div>
      <div className="flex flex-col gap-4">
        <Skeleton className="h-16 w-full rounded-card" />
        <Skeleton className="h-16 w-full rounded-card" />
      </div>
    </SkeletonPage>
  );
}
