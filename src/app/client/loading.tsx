import { PageContainer } from "@/design-system/layout/page-container";
import { Skeleton } from "@/design-system/atoms/skeleton";

// Shown the moment a client clicks to another page of the zone, while that
// page's data loads: the header and bottom nav (layout) stay, only the page
// area turns into placeholders, so the click feels instant instead of the
// old page just sitting there.
export default function ClientLoading() {
  return (
    <PageContainer aria-busy="true">
      <span className="sr-only" role="status">
        Načítám…
      </span>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-40 w-full rounded-card" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
      </div>
    </PageContainer>
  );
}
