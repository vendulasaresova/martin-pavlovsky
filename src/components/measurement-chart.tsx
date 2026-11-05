"use client";

import { LinePath } from "@visx/shape";
import { scaleLinear, scalePoint } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { ChartCrosshair, ChartCrosshairDate } from "@/components/chart-crosshair";
import { useChartHover } from "@/hooks/use-chart-hover";
import { cn } from "@/lib/utils";
import type { ClientMeasurement } from "@/lib/db/queries/measurements";

const WIDTH = 320;
const HEIGHT = 96;
const PAD_Y = 10;

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

function formatShortDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M.", { locale: cs });
}

// Single-series weight trend (plus an optional target-weight dashed
// reference line) — shared by the admin client detail page and the client
// zone. Bare by design: no gridlines/axis/fill, just the line and first/last
// date as plain text — visx supplies the scale/curve math.
export function WeightProgressChart({
  measurements,
  targetWeightKg,
  className,
  // "light" renders the line/labels in white for use on a dark (bg-primary) surface.
  variant = "wine",
  // Drops the delta summary, leaving just the compact line itself.
  minimal = false,
}: {
  measurements: ClientMeasurement[];
  targetWeightKg?: number | null;
  className?: string;
  variant?: "wine" | "light";
  minimal?: boolean;
}) {
  const isLight = variant === "light";
  const lineColor = isLight ? "#ffffff" : "var(--foreground)";

  const hasTarget = targetWeightKg != null;
  const weights = measurements.map((m) => m.weightKg);
  const scaleValues = hasTarget ? [...weights, targetWeightKg] : weights;
  const min = Math.min(...scaleValues);
  const max = Math.max(...scaleValues);
  const range = Math.max(max - min, 1);
  const pad = range * 0.3;

  const xScale = scalePoint({
    domain: measurements.map((m) => m.measuredAt),
    range: [4, WIDTH - 4],
  });
  const yScale = scaleLinear({
    domain: [min - pad, max + pad],
    range: [HEIGHT - PAD_Y, PAD_Y],
  });
  const xOf = (m: ClientMeasurement) => xScale(m.measuredAt) ?? 0;
  const yOf = (m: ClientMeasurement) => yScale(m.weightKg);

  const { svgRef, hoveredIndex, handleMouseMove, handleMouseLeave, handleTouchMove } = useChartHover(
    measurements.map(xOf),
    WIDTH
  );

  if (measurements.length === 0) {
    return (
      <div
        className={cn(
          "flex h-24 items-center justify-center text-sm",
          isLight ? "text-white/60" : "text-muted-foreground",
          className
        )}
      >
        Zatím žádná měření.
      </div>
    );
  }

  const hovered = hoveredIndex !== null ? measurements[hoveredIndex] : null;
  const startWeight = measurements[0].weightKg;
  const last = measurements[measurements.length - 1];
  const targetY = (i: number) =>
    hasTarget
      ? yScale(
          startWeight +
            (targetWeightKg! - startWeight) *
              (measurements.length === 1 ? 1 : i / (measurements.length - 1))
        )
      : 0;

  const delta = last.weightKg - measurements[0].weightKg;

  return (
    <div className={cn("flex flex-col gap-3", minimal && "h-full", className)}>
      {!minimal && (
        <div className="flex items-center justify-between gap-3">
          {hovered ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">
                {formatWeight(hovered.weightKg)} kg
              </span>
            </p>
          ) : measurements.length > 1 ? (
            <p className="text-sm text-muted-foreground">
              {delta === 0 ? (
                "Beze změny od prvního záznamu"
              ) : (
                <>
                  <span className="font-semibold text-foreground">
                    {delta > 0 ? "+" : ""}
                    {formatWeight(delta)} kg
                  </span>{" "}
                  od prvního záznamu
                </>
              )}
            </p>
          ) : (
            <span />
          )}
          {hasTarget && (
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-px w-3 bg-foreground" aria-hidden />
                Realita
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-px w-3 border-t border-dashed border-muted-foreground" aria-hidden />
                Doporučovaný průběh
              </span>
            </div>
          )}
        </div>
      )}
      <div className={cn("flex flex-col gap-1", minimal && "h-full")}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className={cn(
            "w-full",
            minimal ? "h-full" : "h-24",
            !minimal && "cursor-crosshair touch-pan-y"
          )}
          role="img"
          aria-label={`Vývoj hmotnosti: ${measurements.map((m) => `${formatShortDate(m.measuredAt)} ${formatWeight(m.weightKg)} kg`).join(", ")}`}
          onMouseMove={!minimal ? handleMouseMove : undefined}
          onMouseLeave={!minimal ? handleMouseLeave : undefined}
          onTouchStart={!minimal ? handleTouchMove : undefined}
          onTouchMove={!minimal ? handleTouchMove : undefined}
        >
          <LinePath
            data={measurements}
            x={xOf}
            y={yOf}
            curve={curveMonotoneX}
            stroke={lineColor}
            strokeWidth={minimal ? 1.25 : 1.5}
            vectorEffect="non-scaling-stroke"
          />
          {hasTarget && (
            <LinePath
              data={measurements}
              x={xOf}
              y={(_m, i) => targetY(i)}
              curve={curveMonotoneX}
              stroke={lineColor}
              strokeWidth={1.25}
              strokeDasharray="4 4"
              strokeOpacity={0.7}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {!minimal &&
            measurements.map((m) => (
              <circle key={m.id} cx={xOf(m)} cy={yOf(m)} r={7} fill="transparent">
                <title>{`${formatShortDate(m.measuredAt)}: ${formatWeight(m.weightKg)} kg`}</title>
              </circle>
            ))}
          {!minimal && (
            <circle cx={xOf(last)} cy={yOf(last)} r={2.5} fill={lineColor} />
          )}
          {!minimal && hovered && (
            <>
              <circle cx={xOf(hovered)} cy={yOf(hovered)} r={3} fill={lineColor} />
              <ChartCrosshair x={xOf(hovered)} height={HEIGHT} />
            </>
          )}
        </svg>
        {!minimal && (
          <div className="relative">
            <div
              className={cn(
                "flex justify-between text-[10px]",
                isLight ? "text-white/60" : "text-muted-foreground",
                hovered && "invisible"
              )}
            >
              <span>{formatShortDate(measurements[0].measuredAt)}</span>
              {measurements.length > 1 && <span>{formatShortDate(last.measuredAt)}</span>}
            </div>
            {hovered && (
              <ChartCrosshairDate
                xPercent={(xOf(hovered) / WIDTH) * 100}
                label={formatShortDate(hovered.measuredAt)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
