"use client";

import { useState } from "react";

import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  keyof typeof BOOKING_CATEGORY_LABELS,
  string,
][];

// Trénink / Konzultace / Masáž toggle chips over a list of appointments —
// shared by the admin's client detail and the client zone's Termíny, so the
// two filter the same way. All categories are on by default: the filter is
// for narrowing down, not an opt-in.
export function useCategoryFilter() {
  const [active, setActive] = useState<Set<string>>(
    () => new Set(CATEGORY_OPTIONS.map(([value]) => value))
  );

  function toggle(value: string) {
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      return next;
    });
  }

  // An item whose category we don't recognize stays visible rather than
  // silently disappearing behind the filter.
  function matches(category: string | null) {
    return !category || active.has(category);
  }

  return { active, toggle, matches };
}

export function CategoryFilter({
  active,
  onToggle,
}: {
  active: Set<string>;
  onToggle: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {CATEGORY_OPTIONS.map(([value, label]) => {
        const isActive = active.has(value);
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onToggle(value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors",
              isActive
                ? "border-slate-700 bg-slate-700 text-white dark:border-slate-600 dark:bg-slate-600"
                : "border-border text-muted-foreground hover:bg-muted/50"
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
