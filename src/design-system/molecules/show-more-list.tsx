"use client";

import { useState, type ReactNode } from "react";

import { DisclosureButton } from "@/design-system/atoms/disclosure-button";
import { ItemList, type ItemListProps } from "@/design-system/molecules/list-item";

export const SHOW_MORE_INITIAL_COUNT = 3;

// The button on its own, for lists that aren't a plain stack of items
// (e.g. table rows in the admin's measurement tables).
// R7: a list going back in time says „Zobrazit starší“, any other list „Zobrazit další“.
export function ShowMoreToggle({
  hiddenCount,
  expanded,
  onToggle,
  history = false,
}: {
  hiddenCount: number;
  expanded: boolean;
  onToggle: () => void;
  /** Past items, newest first: the button reads „Zobrazit starší“. */
  history?: boolean;
}) {
  if (hiddenCount <= 0) return null;
  return (
    <DisclosureButton expanded={expanded} onClick={onToggle}>
      {expanded ? "Zobrazit méně" : `${history ? "Zobrazit starší" : "Zobrazit další"} (${hiddenCount})`}
    </DisclosureButton>
  );
}

// The most recent few items, then a button revealing the rest — for past
// appointments (client zone's Termíny and the admin's client detail), where
// the latest handful is what matters and older history is one click away.
export function ShowMoreList<T>({
  items,
  renderItem,
  initialCount = SHOW_MORE_INITIAL_COUNT,
  itemList,
  history = false,
}: {
  /** Past items, newest first: „Zobrazit starší“. */
  history?: boolean;
  items: T[];
  renderItem: (item: T) => ReactNode;
  initialCount?: number;
  // When the items are ListItems: wrap them in an ItemList of this variant.
  itemList?: ItemListProps["variant"];
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, initialCount);
  const hiddenCount = items.length - initialCount;

  return (
    <div className="flex flex-col gap-2">
      {itemList ? <ItemList variant={itemList}>{shown.map(renderItem)}</ItemList> : shown.map(renderItem)}
      <ShowMoreToggle
        hiddenCount={hiddenCount}
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
        history={history}
      />
    </div>
  );
}
