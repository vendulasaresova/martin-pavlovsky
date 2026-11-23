"use client";

import type * as React from "react";

import { LineChart } from "@/design-system/organisms/line-chart";

export type ProgressPoint = { date: string; cumulative: number };

// Cumulative completed sessions over time (any category, see
// getClientStats' progressSeries) — same solid-line-plus-dashed-reference
// shape as WeightProgressChart (components/measurement-chart.tsx), just
// built from a running count instead of a measured value. Deliberately a
// line that can only ever climb — this is meant to feel like visible proof
// of showing up, not a number that can go the wrong way. The dashed line
// is a straight reference from the first session to the latest one at this
// client's own average pace (same interpolation trick
// WeightProgressChart's "Doporučovaný průběh" uses, just anchored to their
// own running total instead of an external target weight) — solid running
// above it means recently faster than their own average, below means
// slower. No fabricated external benchmark either way.
export function ProgressLineChart({
  points,
  empty,
}: {
  points: ProgressPoint[];
  /** Shown instead of the plain sentence when there's no session yet. */
  empty?: React.ReactNode;
}) {
  const max = Math.max(1, ...points.map((p) => p.cumulative));
  const last = points[points.length - 1];
  const count = (value: number) => String(Math.round(value));

  return (
    <LineChart
      data={points}
      date={(p) => p.date}
      label="Absolvovaná sezení"
      emptyText="Zatím žádná sezení."
      empty={empty}
      yDomain={[0, max * 1.15]}
      legend={points.length > 1}
      series={[
        { key: "real", label: "Realita", value: (p) => p.cumulative, format: count },
        ...(points.length > 1
          ? [
              {
                key: "pace",
                label: "Průměrné tempo",
                style: "dashed" as const,
                reference: true,
                format: count,
                value: (_p: ProgressPoint, i: number) => (last.cumulative * i) / (points.length - 1),
              },
            ]
          : []),
      ]}
      summary={(hovered) => (
        <>
          <span className="font-medium text-foreground">{(hovered ?? last).cumulative}</span>{" "}
          {hovered ? "" : "sezení celkem"}
        </>
      )}
    />
  );
}
