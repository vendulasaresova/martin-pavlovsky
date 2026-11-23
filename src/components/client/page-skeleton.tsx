import type * as React from "react";

import { Skeleton } from "@/design-system/atoms/skeleton";
import { PageContainer } from "@/design-system/layout/page-container";
import { cn } from "@/lib/utils";

// Loading placeholders for the client zone's pages (each route's
// loading.tsx): the same frame as the real page (PageContainer, header,
// sections, cards), only grey blocks, so the page appears the moment it's
// clicked and the content then fills in without a jump.

/** The page frame, announced to screen readers as loading. */
export function SkeletonPage({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer aria-busy="true">
      <span className="sr-only" role="status">
        Načítám…
      </span>
      {children}
    </PageContainer>
  );
}

/** Page title, optionally with the „← Přehled“ back link above it and a button beside it. */
export function SkeletonHeader({ back = false, action = false }: { back?: boolean; action?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {back && <Skeleton className="h-3.5 w-20" />}
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-44" />
        {action && <Skeleton className="h-10 w-36 rounded-full" />}
      </div>
    </div>
  );
}

/** A section: its heading and what's in it. */
export function SkeletonSection({
  action = false,
  children,
}: {
  action?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-5 w-32" />
        {action && <Skeleton className="h-8 w-28 rounded-full" />}
      </div>
      {children}
    </div>
  );
}

/** A card-sized block. */
export function SkeletonCard({ className }: { className?: string }) {
  return <Skeleton className={cn("h-24 w-full rounded-card", className)} />;
}

/** One quiet line of text (an empty list's sentence, a list row). */
export function SkeletonLine({ className }: { className?: string }) {
  return <Skeleton className={cn("h-4 w-56 max-w-full", className)} />;
}
