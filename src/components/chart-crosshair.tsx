import { cn } from "@/lib/utils";

// Dashed vertical guideline drawn on hover over a bare line chart, marking
// which data point the mouse is nearest to. Just the line — the date goes
// in the HTML row below the chart (see ChartCrosshairDate), not squeezed
// into tiny SVG text.
export function ChartCrosshair({
  x,
  height,
  color = "var(--muted-foreground)",
}: {
  x: number;
  height: number;
  color?: string;
}) {
  return (
    <line
      x1={x}
      x2={x}
      y1={0}
      y2={height}
      stroke={color}
      strokeWidth={1}
      strokeDasharray="3 3"
      vectorEffect="non-scaling-stroke"
      pointerEvents="none"
    />
  );
}

// HTML companion to ChartCrosshair: the hovered date, at normal text size,
// sitting in the same row as (and while hovering, replacing) the static
// first/last date labels below the chart — not crammed into the SVG.
// Requires the SVG to use preserveAspectRatio="none" so xPercent (a plain
// fraction of the viewBox) lines up with a CSS left percentage of the same
// full-width box.
export function ChartCrosshairDate({ xPercent, label }: { xPercent: number; label: string }) {
  const align = xPercent < 15 ? "left" : xPercent > 85 ? "right" : "center";
  return (
    <span
      className={cn(
        "absolute top-0 text-xs font-semibold text-foreground",
        align === "left" && "left-0",
        align === "right" && "right-0",
        align === "center" && "-translate-x-1/2"
      )}
      style={align === "center" ? { left: `${xPercent}%` } : undefined}
    >
      {label}
    </span>
  );
}
