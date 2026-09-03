"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { useClientNavTabs } from "./nav-tabs";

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
  trainingPlanAssignmentId,
}: {
  nutritionPlanAssignmentId: string | null;
  trainingPlanAssignmentId: string | null;
}) {
  const tabs = useClientNavTabs({ nutritionPlanAssignmentId, trainingPlanAssignmentId });
  const activeIndex = tabs.findIndex((tab) => tab.active);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-6 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:hidden">
      {/* Full-bleed glass backdrop, behind the pill — starts at the pill's
          vertical center (top-7 = half of its 56px height) and runs down
          through the safe-area padding. Masked so the blur/tint fades in
          instead of cutting off in a hard line at that midpoint. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-7 bottom-0 bg-background/70 backdrop-blur-xl"
        style={{
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 55%)",
          maskImage: "linear-gradient(to bottom, transparent, black 55%)",
        }}
      />
      <div className="relative mx-auto flex w-fit items-center gap-3 rounded-full bg-primary p-1.5 text-primary-foreground shadow-md">
        {/* One shared "pill" that slides to the active tab's slot, instead
            of each tab toggling its own background — TAB_SIZE/TAB_GAP have
            to match the Link's size-11 and the row's gap-3 exactly, since
            the offset is computed in px, not read from layout. */}
        {activeIndex >= 0 && (
          <div
            data-slot="bottom-nav-indicator"
            aria-hidden="true"
            className="absolute top-1.5 left-1.5 size-11 rounded-full bg-background transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${activeIndex * (TAB_SIZE + TAB_GAP)}px)` }}
          />
        )}
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-label={tab.label}
              className={cn(
                "relative z-10 flex size-11 items-center justify-center rounded-full transition-colors",
                tab.active ? "text-primary" : "text-primary-foreground"
              )}
            >
              <Icon className="size-5" strokeWidth={tab.active ? 2 : 1.5} />
              <span className="sr-only">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
