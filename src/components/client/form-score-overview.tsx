"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { SingleMetricTrendChart } from "@/components/single-metric-trend-chart";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import { computeFormScore, pointsWord, type FormScoreProfile } from "@/lib/form-score";

// The dashboard's progress tile: Skóre formy from the first InBody scan on
// (a number alone, then its course once there's a second scan), linking to
// Měření for the detail. The caller only renders it when the score can be
// computed at all (see client/page.tsx).
export function FormScoreOverview({
  measurements,
  profile,
}: {
  measurements: ClientInbodyMeasurement[];
  profile: FormScoreProfile;
}) {
  const history = measurements.map((m) => ({
    measuredAt: m.measuredAt,
    value: computeFormScore(profile, m)?.total ?? 0,
  }));
  const latest = history[history.length - 1];

  return (
    <Link
      href="/client/mereni"
      className="group flex h-full flex-col justify-center gap-2 outline-none"
    >
      <span className="flex items-center justify-between text-xs text-muted-foreground">
        Skóre formy
        <span className="inline-flex items-center gap-0.5 transition-colors group-hover:text-foreground">
          Detail
          <ChevronRight className="size-3.5" />
        </span>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tracking-tight text-foreground">
          {latest.value}
        </span>
        <span className="text-sm text-muted-foreground">
          {pointsWord(latest.value)} ze 100
        </span>
      </span>
      {history.length > 1 ? (
        <SingleMetricTrendChart
          data={history}
          decimals={0}
          unitFor={pointsWord}
          deltaLabel="od prvního měření"
        />
      ) : (
        <span className="text-sm text-muted-foreground">
          První měření. Průběh uvidíš od dalšího.
        </span>
      )}
    </Link>
  );
}
