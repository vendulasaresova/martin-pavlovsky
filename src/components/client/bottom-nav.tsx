"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { useClientNavTabs } from "./nav-tabs";
import { currentPageProps } from "@/design-system/layout/nav";

// px — has to match the Link's size-11 and the row's gap-3 below exactly,
// since the sliding indicator's offset is computed from these, not read
// back from actual layout.
const TAB_SIZE = 44;
const TAB_GAP = 12;

// Mobile-only primary nav (see layout.tsx: the header's DesktopNav is
// hidden below `md`) — the header still carries brand/notifications/avatar,
// this carries wayfinding between the client zone's main sections.
export function BottomNav({
  nutritionPlanAssignmentId,
  hasTraining,
}: {
  nutritionPlanAssignmentId: string | null;
  hasTraining: boolean;
}) {
  const tabs = useClientNavTabs({ nutritionPlanAssignmentId, hasTraining });
  const activeIndex = tabs.findIndex((tab) => tab.active);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-6 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:hidden print:hidden">
      {/* Solid-ish floating pill, not a content-blending gradient — needs to
          stay legible over whatever scrolls underneath it (photos, the dark
          hero card, coloured badges), so bg-background/90 + a ring/shadow do
          the separating instead of relying on blur and contrast alone. */}
      <div className="rounded-full bg-background/90 p-1.5 shadow-lg ring-1 ring-foreground/10 backdrop-blur-xl">
        <div className="relative flex items-center gap-3">
          {/* One shared solid circle that slides to the active tab's slot,
              instead of each tab toggling its own background — TAB_SIZE/TAB_GAP
              have to match the Link's size-11 and the row's gap-3 exactly,
              since the offset is computed in px, not read from layout. */}
          {activeIndex >= 0 && (
            <div
              data-slot="bottom-nav-indicator"
              aria-hidden="true"
              // Pure white, same as the client zone's elevated Card surfaces
              // (ring-0 in card.tsx) — no border/shadow, reads against the
              // pill's bg-background/90 via contrast alone.
              className="absolute top-0 left-0 size-11 rounded-full bg-card transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${activeIndex * (TAB_SIZE + TAB_GAP)}px)` }}
            />
          )}
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                {...currentPageProps(tab.active)}
                aria-label={tab.label}
                className={cn(
                  "relative z-10 flex size-11 items-center justify-center rounded-full transition-colors",
                  tab.active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <Icon className="size-5" strokeWidth={tab.active ? 2 : 1.5} />
                <span className="sr-only">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
