"use client";

import { LinePath } from "@visx/shape";
import { scaleLinear, scalePoint } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { cn } from "@/lib/utils";

const WIDTH = 320;
const HEIGHT = 96;
const PAD_Y = 10;

function formatShortDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M.", { locale: cs });
}

// Deliberately bare: no gridlines, no axis, no ticks, no fill — just the
// line and the first/last date as plain text underneath, matching
// InbodyCompositionChart's line-only look. visx supplies the scale/curve
// math (so this isn't hand-rolled Catmull-Rom anymore); everything drawn is
// opted into explicitly, nothing comes for free the way a full chart-library
// default would.
export function SingleMetricTrendChart({
  data,
  unit = "",
  decimals = 1,
  deltaLabel,
  color = "var(--foreground)",
  className,
}: {
  data: { measuredAt: string; value: number }[];
  unit?: string;
  decimals?: number;
  // Suffix after the delta number, e.g. "od prvního měření".
  deltaLabel: string;
  color?: string;
  className?: string;
}) {
  const formatValue = (value: number) =>
    `${value.toLocaleString("cs-CZ", { maximumFractionDigits: decimals })}${unit ? ` ${unit}` : ""}`;

  if (data.length === 0) {
    return (
      <div className={cn("flex h-24 items-center justify-center text-sm text-muted-foreground", className)}>
        Zatím žádná data.
      </div>
    );
  }

  const delta = data[data.length - 1].value - data[0].value;
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  const pad = range * 0.3;

  const xScale = scalePoint({
    domain: data.map((d) => d.measuredAt),
    range: [4, WIDTH - 4],
  });
  const yScale = scaleLinear({
    domain: [min - pad, max + pad],
    range: [HEIGHT - PAD_Y, PAD_Y],
  });
  const xOf = (d: { measuredAt: string }) => xScale(d.measuredAt) ?? 0;
  const yOf = (d: { value: number }) => yScale(d.value);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {data.length > 1 && (
        <p className="text-sm text-muted-foreground">
          {delta === 0 ? (
            `Beze změny ${deltaLabel}`
          ) : (
            <>
              <span className="font-semibold text-foreground">
                {delta > 0 ? "+" : ""}
                {formatValue(delta)}
              </span>{" "}
              {deltaLabel}
            </>
          )}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-24 w-full" role="img" aria-label={data.map((d) => `${formatShortDate(d.measuredAt)} ${formatValue(d.value)}`).join(", ")}>
          <LinePath
            data={data}
            x={xOf}
            y={yOf}
            curve={curveMonotoneX}
            stroke={color}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
          {data.map((d, i) => (
            <circle key={d.measuredAt} cx={xOf(d)} cy={yOf(d)} r={i === data.length - 1 ? 2.5 : 7} fill={i === data.length - 1 ? color : "transparent"}>
              <title>{`${formatShortDate(d.measuredAt)}: ${formatValue(d.value)}`}</title>
            </circle>
          ))}
        </svg>
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>{formatShortDate(data[0].measuredAt)}</span>
          {data.length > 1 && <span>{formatShortDate(data[data.length - 1].measuredAt)}</span>}
        </div>
      </div>
    </div>
  );
}
