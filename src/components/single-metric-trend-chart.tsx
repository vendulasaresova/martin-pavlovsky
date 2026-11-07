"use client";

import { LineChart } from "@/design-system/organisms/line-chart";

// Deliberately bare: no gridlines, no axis, no ticks, no fill — just the
// line and the first/last date as plain text underneath, matching
// InbodyCompositionChart's line-only look. visx supplies the scale/curve
// math (so this isn't hand-rolled Catmull-Rom anymore); everything drawn is
// opted into explicitly, nothing comes for free the way a full chart-library
// default would.
export function SingleMetricTrendChart({
  data,
  unit = "",
  unitFor,
  decimals = 1,
  deltaLabel,
  className,
  onHoveredIndexChange,
}: {
  data: { measuredAt: string; value: number }[];
  unit?: string;
  // Unit that depends on the number, e.g. Czech "1 bod / 2 body / 5 bodů";
  // takes precedence over `unit`.
  unitFor?: (value: number) => string;
  decimals?: number;
  // Suffix after the delta number, e.g. "od prvního měření".
  deltaLabel: string;
  className?: string;
  onHoveredIndexChange?: (index: number | null) => void;
}) {
  const formatValue = (value: number) => {
    const suffix = unitFor ? unitFor(value) : unit;
    return `${value.toLocaleString("cs-CZ", { maximumFractionDigits: decimals })}${suffix ? ` ${suffix}` : ""}`;
  };
  const delta = data.length > 0 ? data[data.length - 1].value - data[0].value : 0;

  return (
    <LineChart
      data={data}
      date={(d) => d.measuredAt}
      series={[{ key: "value", label: "Hodnota", value: (d) => d.value, format: formatValue }]}
      label="Průběh"
      className={className}
      onHoveredIndexChange={onHoveredIndexChange}
      summary={(hovered) =>
        hovered ? (
          <span className="font-semibold text-foreground">{formatValue(hovered.value)}</span>
        ) : data.length > 1 ? (
          delta === 0 ? (
            `Beze změny ${deltaLabel}`
          ) : (
            <>
              <span className="font-semibold text-foreground">
                {delta > 0 ? "+" : ""}
                {formatValue(delta)}
              </span>{" "}
              {deltaLabel}
            </>
          )
        ) : null
      }
    />
  );
}
