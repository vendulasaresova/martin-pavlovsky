import { SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function ObjednatLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonSection>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard className="h-64 sm:col-span-2" />
          <SkeletonCard className="h-64" />
        </div>
      </SkeletonSection>
    </SkeletonPage>
  );
}
