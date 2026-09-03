"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { useClientNavTabs } from "./nav-tabs";

// Header-only primary nav (md+) — same pill visual language as BottomNav,
// including the sliding indicator, but measured from the DOM instead of a
// fixed slot size: unlike BottomNav's equal-width icon buttons, each tab
// here is only as wide as its label, so the indicator's position/width
// can't be computed from a constant the way BottomNav's can.
export function DesktopNav({
  nutritionPlanAssignmentId,
  trainingPlanAssignmentId,
}: {
  nutritionPlanAssignmentId: string | null;
  trainingPlanAssignmentId: string | null;
}) {
  const tabs = useClientNavTabs({ nutritionPlanAssignmentId, trainingPlanAssignmentId });
  const activeIndex = tabs.findIndex((tab) => tab.active);
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const el = activeIndex >= 0 ? tabRefs.current[activeIndex] : null;
    setIndicator(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [activeIndex, tabs.length]);

  return (
    <nav
      className={cn(
        "relative hidden items-center gap-1 rounded-full bg-background p-1.5 md:flex",
        // Neumorphic "carved in" look — a dark shadow just inside the top
        // edge (as if that lip isn't catching light) plus a soft light
        // highlight just inside the bottom edge (ambient bounce), instead
        // of a regular drop shadow which would read as floating, not sunken.
        "shadow-[inset_0_2px_3px_0_rgba(0,0,0,0.12),inset_0_-1px_1px_0_rgba(255,255,255,0.8)]"
      )}
    >
      {indicator && (
        <div
          aria-hidden="true"
          className="absolute top-1.5 bottom-1.5 left-0 rounded-full bg-card shadow-md transition-[transform,width] duration-300 ease-out"
          style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
        />
      )}
      {tabs.map((tab, i) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            className="relative z-10 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-foreground"
          >
            <Icon className="size-4" strokeWidth={tab.active ? 2 : 1.5} />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
