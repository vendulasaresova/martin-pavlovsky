import { SkeletonCard, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function MereniLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader action />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard className="h-40" />
        <SkeletonCard className="h-40" />
      </div>
      <SkeletonSection>
        <SkeletonLine />
      </SkeletonSection>
      <SkeletonSection>
        <SkeletonLine />
      </SkeletonSection>
    </SkeletonPage>
  );
}
