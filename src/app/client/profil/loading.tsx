import { SkeletonCard, SkeletonHeader, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function ProfilLoading() {
  return (
    <SkeletonPage>
      <SkeletonHeader back />
      <SkeletonCard className="h-20" />
      <SkeletonCard className="h-16" />
      <SkeletonSection action>
        <SkeletonCard className="h-16" />
      </SkeletonSection>
    </SkeletonPage>
  );
}
