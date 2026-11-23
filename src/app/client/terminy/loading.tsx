import { SkeletonCard, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function TerminyLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader action />
      <SkeletonSection>
        <SkeletonCard className="h-16" />
        <SkeletonCard className="h-16" />
      </SkeletonSection>
      <SkeletonSection>
        <SkeletonLine />
      </SkeletonSection>
    </SkeletonPage>
  );
}
