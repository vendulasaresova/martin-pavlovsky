"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

export const SHOW_MORE_INITIAL_COUNT = 3;

// The button on its own, for lists that aren't a plain stack of items
// (e.g. table rows in the admin's measurement tables).
export function ShowMoreToggle({
  hiddenCount,
  expanded,
  onToggle,
}: {
  hiddenCount: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  if (hiddenCount <= 0) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="self-start text-muted-foreground"
      onClick={onToggle}
    >
      {expanded ? "Zobrazit méně" : `Zobrazit další (${hiddenCount})`}
    </Button>
  );
}

// Content of one <td> in a table row hidden behind ShowMoreToggle. The row
// stays in the table, just zero-height and invisible (pair it with
// `inert` on the <tr> and `py-0` on its cells), so it still takes part in
// column sizing — adding the rows only on expand made every column re-size
// and the table visibly jump.
export function ShowMoreCell({
  collapsed,
  children,
}: {
  collapsed: boolean;
  children: ReactNode;
}) {
  if (!collapsed) return children;
  return <div className="invisible h-0 overflow-hidden">{children}</div>;
}

// The most recent few items, then a button revealing the rest — for past
// appointments (client zone's Termíny and the admin's client detail), where
// the latest handful is what matters and older history is one click away.
export function ShowMoreList<T>({
  items,
  renderItem,
  initialCount = SHOW_MORE_INITIAL_COUNT,
}: {
  items: T[];
  renderItem: (item: T) => ReactNode;
  initialCount?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, initialCount);
  const hiddenCount = items.length - initialCount;

  return (
    <div className="flex flex-col gap-2">
      {shown.map(renderItem)}
      <ShowMoreToggle
        hiddenCount={hiddenCount}
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
      />
    </div>
  );
}
