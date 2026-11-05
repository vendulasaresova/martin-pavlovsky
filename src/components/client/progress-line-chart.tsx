"use client";

import { LinePath } from "@visx/shape";
import { scaleLinear, scalePoint } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { ChartCrosshair, ChartCrosshairDate } from "@/components/chart-crosshair";
import { useChartHover } from "@/hooks/use-chart-hover";
import { cn } from "@/lib/utils";

const WIDTH = 320;
const HEIGHT = 96;
const PAD_Y = 10;

function formatShortDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M.", { locale: cs });
}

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
export function ProgressLineChart({ points }: { points: ProgressPoint[] }) {
  const xScale = scalePoint({
    domain: points.map((p) => p.date),
    range: [4, WIDTH - 4],
  });
  const max = Math.max(1, ...points.map((p) => p.cumulative));
  const yScale = scaleLinear({
    domain: [0, max * 1.15],
    range: [HEIGHT - PAD_Y, PAD_Y],
  });
  const xOf = (p: ProgressPoint) => xScale(p.date) ?? 0;
  const yOf = (p: ProgressPoint) => yScale(p.cumulative);

  const { svgRef, hoveredIndex, handleMouseMove, handleMouseLeave, handleTouchMove } = useChartHover(
    points.map(xOf),
    WIDTH
  );

  if (points.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
        Zatím žádná sezení.
      </div>
    );
  }

  const hovered = hoveredIndex !== null ? points[hoveredIndex] : null;
  const last = points[points.length - 1];
  const referenceY = (i: number) =>
    yScale(
      points.length === 1
        ? last.cumulative
        : (last.cumulative * i) / (points.length - 1)
    );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {(hovered ?? last).cumulative}
          </span>{" "}
          {hovered ? "" : "sezení celkem"}
        </p>
        {points.length > 1 && (
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-px w-3 bg-foreground" aria-hidden />
              Realita
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-px w-3 border-t border-dashed border-muted-foreground" aria-hidden />
              Průměrné tempo
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="h-24 w-full cursor-crosshair touch-pan-y"
          role="img"
          aria-label={`Absolvovaná sezení celkem: ${last.cumulative}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
        >
          <LinePath
            data={points}
            x={xOf}
            y={yOf}
            curve={curveMonotoneX}
            stroke="var(--foreground)"
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
          {points.length > 1 && (
            <LinePath
              data={points}
              x={xOf}
              y={(_p, i) => referenceY(i)}
              curve={curveMonotoneX}
              stroke="var(--foreground)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {points.map((p, i) => (
            <circle key={i} cx={xOf(p)} cy={yOf(p)} r={7} fill="transparent">
              <title>{`${formatShortDate(p.date)}: ${p.cumulative}`}</title>
            </circle>
          ))}
          <circle cx={xOf(last)} cy={yOf(last)} r={2.5} fill="var(--foreground)" />
          {hovered && (
            <>
              <circle cx={xOf(hovered)} cy={yOf(hovered)} r={3} fill="var(--foreground)" />
              <ChartCrosshair x={xOf(hovered)} height={HEIGHT} />
            </>
          )}
        </svg>
        <div className="relative">
          <div
            className={cn(
              "flex justify-between text-[10px] text-muted-foreground",
              hovered && "invisible"
            )}
          >
            <span>{formatShortDate(points[0].date)}</span>
            {points.length > 1 && <span>{formatShortDate(last.date)}</span>}
          </div>
          {hovered && (
            <ChartCrosshairDate
              xPercent={(xOf(hovered) / WIDTH) * 100}
              label={formatShortDate(hovered.date)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
