"use client";

import { LineChart } from "@/design-system/organisms/line-chart";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";

function formatKg(kg: number) {
  return `${kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} kg`;
}

// Two bare lines sharing one kg axis, no fill — with two overlapping series
// a gradient fill on each would just muddy the read, so this stays lines +
// a last-point dot + a plain text legend (no chrome around it).
export function InbodyCompositionChart({
  measurements,
}: {
  measurements: ClientInbodyMeasurement[];
}) {
  const allValues = measurements.flatMap((m) => [m.smmKg, m.fatMassKg]);
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const pad = Math.max(max - min, 1) * 0.25;

  return (
    <LineChart
      data={measurements}
      date={(m) => m.measuredAt}
      label="Tělesné složení"
      size="lg"
      legend
      yDomain={[Math.max(0, min - pad), max + pad]}
      series={[
        { key: "smm", label: "Svalová hmota", value: (m) => m.smmKg, format: formatKg },
        { key: "fat", label: "Tuková hmota", value: (m) => m.fatMassKg, format: formatKg, style: "dashed" },
      ]}
    />
  );
}
