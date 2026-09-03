"use client";

import { LinePath } from "@visx/shape";
import { scaleLinear, scalePoint } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";

const WIDTH = 320;
const HEIGHT = 120;
const PAD_Y = 10;

function formatShortDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M.", { locale: cs });
}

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
  if (measurements.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
        Zatím žádná data.
      </div>
    );
  }

  const allValues = measurements.flatMap((m) => [m.smmKg, m.fatMassKg]);
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const range = Math.max(max - min, 1);
  const pad = range * 0.25;

  const xScale = scalePoint({
    domain: measurements.map((m) => m.measuredAt),
    range: [4, WIDTH - 4],
  });
  const yScale = scaleLinear({
    domain: [Math.max(0, min - pad), max + pad],
    range: [HEIGHT - PAD_Y, PAD_Y],
  });
  const xOf = (m: ClientInbodyMeasurement) => xScale(m.measuredAt) ?? 0;

  const last = measurements[measurements.length - 1];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-px w-3 bg-foreground" aria-hidden />
          Svalová hmota
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-px w-3 border-t border-dashed border-muted-foreground" aria-hidden />
          Tuková hmota
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-28 w-full"
        role="img"
        aria-label={measurements
          .map((m) => `${formatShortDate(m.measuredAt)}: sval. hmota ${formatKg(m.smmKg)}, tuk. hmota ${formatKg(m.fatMassKg)}`)
          .join(", ")}
      >
        <LinePath
          data={measurements}
          x={xOf}
          y={(m) => yScale(m.fatMassKg)}
          curve={curveMonotoneX}
          stroke="var(--muted-foreground)"
          strokeWidth={1.5}
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />
        <LinePath
          data={measurements}
          x={xOf}
          y={(m) => yScale(m.smmKg)}
          curve={curveMonotoneX}
          stroke="var(--foreground)"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
        {measurements.map((m) => (
          <circle key={`fat-${m.measuredAt}`} cx={xOf(m)} cy={yScale(m.fatMassKg)} r={7} fill="transparent">
            <title>{`${formatShortDate(m.measuredAt)}: tuková hmota ${formatKg(m.fatMassKg)}`}</title>
          </circle>
        ))}
        {measurements.map((m) => (
          <circle key={`smm-${m.measuredAt}`} cx={xOf(m)} cy={yScale(m.smmKg)} r={7} fill="transparent">
            <title>{`${formatShortDate(m.measuredAt)}: svalová hmota ${formatKg(m.smmKg)}`}</title>
          </circle>
        ))}
        <circle cx={xOf(last)} cy={yScale(last.smmKg)} r={2.5} fill="var(--foreground)" />
        <circle cx={xOf(last)} cy={yScale(last.fatMassKg)} r={2.5} fill="var(--muted-foreground)" />
      </svg>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{formatShortDate(measurements[0].measuredAt)}</span>
        {measurements.length > 1 && <span>{formatShortDate(last.measuredAt)}</span>}
      </div>
    </div>
  );
}
