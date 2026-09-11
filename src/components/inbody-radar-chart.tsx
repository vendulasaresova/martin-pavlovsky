"use client";

import { Polygon, getPoints } from "@visx/shape";
import { differenceInYears, format } from "date-fns";
import { cs } from "date-fns/locale";
import { Info } from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import {
  buildRadarMeasurements,
  formatInbodyAxisValue,
  getInbodyAxisDomains,
  inbodyAxisFraction,
  RADAR_AXES,
} from "@/lib/inbody-radar-axes";

const SIZE = 330;
const CENTER = { x: SIZE / 2, y: SIZE / 2 };
const RADIUS = 98;
// visx's Polygon computes each vertex as `360/sides * side - rotate`
// degrees; rotate=90 puts side 0 (the first AXES entry) straight up
// (12 o'clock) instead of its default position on the right.
const ROTATE = 90;
const RINGS = [0.33, 0.66, 1];

const AXES = RADAR_AXES;

function formatShortDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M. yyyy", { locale: cs });
}
const formatAxisValue = formatInbodyAxisValue;

// A small "i" button explaining which direction is good per axis — not
// every axis agrees (Svaly/Voda/Skóre: further out is better; Tuk/Visc.
// tuk/BMI: closer to the middle is better), so the chart's shape alone
// doesn't say it. Exported separately from InbodyRadarChart itself so a
// caller can place it next to whatever heading sits above the chart
// (a ChartCard title, a page's own <h2>, ...) instead of it always floating
// inside the chart's own layout.
export function InbodyRadarInfo() {
  return (
    <Popover>
      <PopoverTrigger
        className="text-muted-foreground hover:text-foreground"
        aria-label="Jak číst tento graf"
      >
        <Info className="size-4" strokeWidth={1.5} />
      </PopoverTrigger>
      <PopoverContent className="w-64">
        <PopoverDescription>
          Svaly, Voda a Skóre: čím dál od středu (blíž vnějšímu kruhu), tím
          líp. U Vody ale pozor — hodně vysoká hodnota může být jen odrazem
          pitného režimu v den měření, ne fyzické kondice.
          <br />
          <br />
          Tuk, Visc. tuk a BMI: naopak čím blíž středu (prostřednímu kruhu),
          tím líp — daleko od středu znamená mimo doporučené rozmezí.
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}

// A compact "shape" comparison, not a time series — this is what a radar
// chart is actually good for: a handful of already-comparable axes, two
// snapshots. Every axis sits on a fixed, published (or well-established
// consumer-fitness) scale — the shape means the same thing for every
// client. Svaly and Voda are shown as % of body weight (see
// buildRadarMeasurements), the same figure InBody itself reports them as,
// not raw kg/l — a universal kg/l number means nothing across different
// body sizes, same reason body-fat-% has always been a %. For every axis
// with a published healthy band, the chart's three background rings *are*
// that band: inner ring = healthyMin, middle ring = the ideal target, outer
// ring = healthyMax — see inbodyAxisFraction. Grid rings/spokes come from
// visx's Polygon (regular hexagon at a given size); the two data shapes are
// Polygon with explicit points, since their vertices aren't evenly spaced.
export function InbodyRadarChart({
  measurements,
  sex = null,
  birthDate = null,
  showLegend = true,
}: {
  measurements: ClientInbodyMeasurement[];
  // Client's sex (from anamnesis) — picks the sex-specific reference bands
  // (Tuk, Svaly, Voda). Null just means those plot without a highlighted
  // "healthy" sub-range; still on their fixed scale.
  sex?: string | null;
  // Picks the age-specific ideal for Visc. tuk. Null falls back to a
  // fixed, non-personalized target — see getInbodyAxisDomains.
  birthDate?: string | null;
  // Drops the "Na začátku / Teď" row — used on the dashboard, where the
  // chart is just a glanceable shape, not a labeled comparison.
  showLegend?: boolean;
}) {
  if (measurements.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        Zatím žádná data.
      </div>
    );
  }

  const data = buildRadarMeasurements(measurements);
  const age = birthDate ? differenceInYears(new Date(), new Date(birthDate)) : null;

  const baseline = data[0];
  const latest = data[data.length - 1];
  const comparing = data.length > 1;

  const domains = getInbodyAxisDomains(sex, age, data);
  const fractionFor = (value: number, domainIndex: number) =>
    inbodyAxisFraction(value, domains[domainIndex]);

  const spokes = getPoints({ sides: AXES.length, size: RADIUS, center: CENTER, rotate: ROTATE });
  const labelPoints = getPoints({ sides: AXES.length, size: RADIUS + 18, center: CENTER, rotate: ROTATE });
  const unitPoints = getPoints({ sides: AXES.length, size: 1, center: CENTER, rotate: ROTATE });

  const pointAtFraction = (i: number, fraction: number): [number, number] => [
    CENTER.x + (unitPoints[i].x - CENTER.x) * RADIUS * fraction,
    CENTER.y + (unitPoints[i].y - CENTER.y) * RADIUS * fraction,
  ];

  const shapePoints = (fractions: number[]): [number, number][] =>
    fractions.map((f, i) => pointAtFraction(i, f));

  const baselineFractions = AXES.map((axis, i) => fractionFor(baseline[axis.key] as number, i));
  const latestFractions = AXES.map((axis, i) => fractionFor(latest[axis.key] as number, i));
  const baselinePoints = shapePoints(baselineFractions);
  const latestPoints = shapePoints(latestFractions);

  return (
    <div className="flex flex-col items-center gap-2">
      {showLegend && comparing && (
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full border border-muted-foreground/60" aria-hidden />
            Na začátku ({formatShortDate(baseline.measuredAt)})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-foreground" aria-hidden />
            Teď ({formatShortDate(latest.measuredAt)})
          </span>
        </div>
      )}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-xs" role="img" aria-label="Srovnání InBody měření">
        {RINGS.map((f) => (
          <Polygon
            key={f}
            sides={AXES.length}
            size={RADIUS * f}
            center={CENTER}
            rotate={ROTATE}
            fill="none"
            stroke="var(--border)"
            strokeWidth={1}
          />
        ))}

        {spokes.map((p, i) => (
          <line key={i} x1={CENTER.x} y1={CENTER.y} x2={p.x} y2={p.y} stroke="var(--border)" strokeWidth={1} />
        ))}

        {comparing && (
          <Polygon
            points={baselinePoints}
            fill="none"
            stroke="var(--muted-foreground)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
        )}
        <Polygon
          points={latestPoints}
          fill="var(--foreground)"
          fillOpacity={0.08}
          stroke="var(--foreground)"
          strokeWidth={1.75}
        />

        {comparing &&
          AXES.map((axis, i) => (
            <circle
              key={`b-${axis.key}`}
              cx={baselinePoints[i][0]}
              cy={baselinePoints[i][1]}
              r={3}
              fill="var(--card)"
              stroke="var(--muted-foreground)"
              strokeWidth={1.5}
            />
          ))}
        {AXES.map((axis, i) => (
          <circle
            key={`l-${axis.key}`}
            cx={latestPoints[i][0]}
            cy={latestPoints[i][1]}
            r={3}
            fill="var(--foreground)"
          />
        ))}

        {AXES.map((axis, i) => {
          const p = labelPoints[i];
          const dx = p.x - CENTER.x;
          const textAnchor = dx > 8 ? "start" : dx < -8 ? "end" : "middle";
          const latestValue = formatAxisValue(latest[axis.key] as number, axis.unit);
          return (
            <text key={axis.key} x={p.x} y={p.y} textAnchor={textAnchor} className="text-xs">
              <tspan x={p.x} dy="-4" dominantBaseline="middle" className="fill-muted-foreground font-medium">
                {axis.label}
              </tspan>
              <tspan x={p.x} dy="13" dominantBaseline="middle" className="fill-foreground text-[11px] font-semibold">
                {latestValue}
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
}
