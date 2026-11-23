import { SkeletonCard, SkeletonHeader, SkeletonPage } from "@/components/client/page-skeleton";

export default function PrednaskyLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader back />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard className="h-72" />
        <SkeletonCard className="h-72" />
        <SkeletonCard className="h-72" />
      </div>
    </SkeletonPage>
  );
}
