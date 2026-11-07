"use client";

import { LineChart } from "@/design-system/organisms/line-chart";
import type { ClientMeasurement } from "@/lib/db/queries/measurements";

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

// Single-series weight trend (plus an optional target-weight dashed
// reference line) — shared by the admin client detail page and the client
// zone. The dashed line runs straight from the first weigh-in to the target,
// so being under it means ahead of plan.
export function WeightProgressChart({
  measurements,
  targetWeightKg,
  className,
}: {
  measurements: ClientMeasurement[];
  targetWeightKg?: number | null;
  className?: string;
}) {
  const hasTarget = targetWeightKg != null;
  const n = measurements.length;
  const start = measurements[0]?.weightKg ?? 0;
  const delta = n > 0 ? measurements[n - 1].weightKg - start : 0;
  const kg = (value: number) => `${formatWeight(value)} kg`;

  return (
    <LineChart
      data={measurements}
      date={(m) => m.measuredAt}
      label="Vývoj hmotnosti"
      emptyText="Zatím žádná měření."
      className={className}
      legend={hasTarget}
      series={[
        { key: "weight", label: "Realita", value: (m) => m.weightKg, format: kg },
        ...(hasTarget
          ? [
              {
                key: "target",
                label: "Doporučovaný průběh",
                style: "dashed" as const,
                reference: true,
                format: kg,
                value: (_m: ClientMeasurement, i: number) =>
                  start + (targetWeightKg! - start) * (n === 1 ? 1 : i / (n - 1)),
              },
            ]
          : []),
      ]}
      summary={(hovered) =>
        hovered ? (
          <span className="font-semibold text-foreground">{kg(hovered.weightKg)}</span>
        ) : n > 1 ? (
          delta === 0 ? (
            "Beze změny od prvního záznamu"
          ) : (
            <>
              <span className="font-semibold text-foreground">
                {delta > 0 ? "+" : ""}
                {kg(delta)}
              </span>{" "}
              od prvního záznamu
            </>
          )
        ) : null
      }
    />
  );
}
