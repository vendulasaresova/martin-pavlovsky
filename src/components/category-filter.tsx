"use client";

import { useState } from "react";

import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";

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
    <ToggleGroup
      type="multiple"
      aria-label="Filtr kategorií"
      value={[...active]}
      onValueChange={(next) => {
        // The hook keeps a toggle(value) API; report whichever one changed.
        const changed = CATEGORY_OPTIONS.find(([value]) => next.includes(value) !== active.has(value));
        if (changed) onToggle(changed[0]);
      }}
    >
      {CATEGORY_OPTIONS.map(([value, label]) => (
        <ToggleGroupItem key={value} value={value}>
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
