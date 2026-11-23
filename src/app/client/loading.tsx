import { SkeletonCard, SkeletonPage, SkeletonSection } from "@/components/client/page-skeleton";

export default function ClientLoading() {
  return (
    <SkeletonPage>
      {/* Přehled: výzva nahoře, dvě karty souhrnu, termíny a přednášky. */}
      <SkeletonCard className="h-20" />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard className="h-32" />
        <SkeletonCard className="h-32" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonSection>
          <SkeletonCard className="h-16" />
        </SkeletonSection>
        <SkeletonSection>
          <SkeletonCard className="h-64" />
        </SkeletonSection>
      </div>
    </SkeletonPage>
  );
}
