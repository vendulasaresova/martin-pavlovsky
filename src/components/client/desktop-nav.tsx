"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { useClientNavTabs } from "./nav-tabs";
import { currentPageProps } from "@/design-system/layout/nav";

// Header-only primary nav (md+) — no container of its own, just the tabs
// flush in the header row; the active tab gets a solid sliding pill behind
// it instead. Measured from the DOM rather than a fixed slot size: unlike
// BottomNav's equal-width icon buttons, each tab here is only as wide as
// its label, so the indicator's position/width can't be computed from a
// constant the way BottomNav's can.
export function DesktopNav({
  nutritionPlanAssignmentId,
  hasTraining,
}: {
  nutritionPlanAssignmentId: string | null;
  hasTraining: boolean;
}) {
  const tabs = useClientNavTabs({ nutritionPlanAssignmentId, hasTraining });
  const activeIndex = tabs.findIndex((tab) => tab.active);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const el = activeIndex >= 0 ? tabRefs.current[activeIndex] : null;
    setIndicator(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [activeIndex, tabs.length]);

  return (
    <nav className="relative hidden items-center gap-1 md:flex">
      {indicator && (
        <div
          aria-hidden="true"
          // Pure white, same as the client zone's elevated Card surfaces
          // (ring-0 in card.tsx) — no border/shadow, the definition comes
          // purely from bg-card reading against the cool-tinted
          // bg-background/backdrop-blur behind it.
          className="absolute inset-y-0 left-0 rounded-full bg-card transition-[transform,width] duration-300 ease-out"
          style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
        />
      )}
      {tabs.map((tab, i) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            {...currentPageProps(tab.active)}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            className={cn(
              "relative z-10 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
              tab.active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-4" strokeWidth={tab.active ? 2 : 1.5} />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
