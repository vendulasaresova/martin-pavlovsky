import { SkeletonCard, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function PlatbyLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader back />
      <SkeletonSection action>
        <SkeletonCard className="h-16" />
      </SkeletonSection>
      <SkeletonSection>
        <SkeletonLine />
        <SkeletonLine className="w-72" />
      </SkeletonSection>
    </SkeletonPage>
  );
}
