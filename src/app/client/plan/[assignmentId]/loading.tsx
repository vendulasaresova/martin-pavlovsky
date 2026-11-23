import { SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function PlanLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader back action />
      <SkeletonCard className="h-28" />
      <SkeletonSection>
        <SkeletonCard className="h-20" />
        <SkeletonCard className="h-20" />
        <SkeletonCard className="h-20" />
      </SkeletonSection>
    </SkeletonPage>
  );
}
