import { SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function TreninkLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader back />
      <SkeletonCard className="h-32" />
      <SkeletonSection>
        <SkeletonCard className="h-16" />
        <SkeletonCard className="h-16" />
        <SkeletonCard className="h-16" />
      </SkeletonSection>
    </SkeletonPage>
  );
}
