"use client";

import { useState } from "react";
import { Polygon, getPoints } from "@visx/shape";
import { differenceInYears, format } from "date-fns";
import { cs } from "date-fns/locale";
import { ArrowLeft, Check, Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  getRecommendedRanges,
  inbodyAxisFraction,
  RADAR_AXES,
  type AxisDomain,
  type RadarMeasurement,
  type RecommendedRange,
} from "@/lib/inbody-radar-axes";

const AXES = RADAR_AXES;
// visx's Polygon computes each vertex as `360/sides * side - rotate`
// degrees; rotate=90 puts side 0 (the first AXES entry) straight up
// (12 o'clock) instead of its default position on the right.
const ROTATE = 90;
const RINGS = [0.33, 0.66, 1];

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

// Pixel geometry for one rendered size of the chart — shared by the compact
// preview and the enlarged dialog view, which only differ in how big the
// hexagon is drawn (spokes/rings/points), not in the underlying 0–1
// fractions (those come from inbodyAxisFraction and don't depend on pixel
// size at all).
function buildGeometry(size: number, radius: number, labelOffset: number) {
  const center = { x: size / 2, y: size / 2 };
  const spokes = getPoints({ sides: AXES.length, size: radius, center, rotate: ROTATE });
  const labelPoints = getPoints({
    sides: AXES.length,
    size: radius + labelOffset,
    center,
    rotate: ROTATE,
  });
  const unitPoints = getPoints({ sides: AXES.length, size: 1, center, rotate: ROTATE });

  const pointAtFraction = (i: number, fraction: number): [number, number] => [
    center.x + (unitPoints[i].x - center.x) * radius * fraction,
    center.y + (unitPoints[i].y - center.y) * radius * fraction,
  ];

  // A short tick mark crossing the spoke at a given fraction, perpendicular
  // to it — used to mark where the recommended range starts/ends.
  const tickAt = (i: number, fraction: number, halfLength: number): [[number, number], [number, number]] => {
    const [px, py] = pointAtFraction(i, fraction);
    const ux = unitPoints[i].x - center.x;
    const uy = unitPoints[i].y - center.y;
    return [
      [px - -uy * halfLength, py - ux * halfLength],
      [px + -uy * halfLength, py + ux * halfLength],
    ];
  };

  return { size, center, radius, spokes, labelPoints, pointAtFraction, tickAt };
}

type Geometry = ReturnType<typeof buildGeometry>;

// The actual hexagon — grid, spokes, the two data shapes, dots, and axis
// labels. Drawn twice by InbodyRadarChart at two different sizes (the
// compact preview and the enlarged dialog), sharing this one definition so
// they can never drift apart. `showRangeTicks` only draws the recommended-
// range tick marks in the enlarged view — at the compact size they just
// crowded a chart that's mostly there for a glanceable shape.
function RadarSvg({
  geometry,
  domains,
  ranges,
  baseline,
  latest,
  comparing,
  showRangeTicks,
  tickHalfLength,
  labelClassName,
  valueClassName,
  className,
}: {
  geometry: Geometry;
  domains: AxisDomain[];
  ranges: (RecommendedRange | null)[];
  baseline: RadarMeasurement;
  latest: RadarMeasurement;
  comparing: boolean;
  showRangeTicks: boolean;
  tickHalfLength: number;
  labelClassName: string;
  valueClassName: string;
  className: string;
}) {
  const { size, center, radius, spokes, labelPoints, pointAtFraction, tickAt } = geometry;
  const fractionFor = (value: number, domainIndex: number) =>
    inbodyAxisFraction(value, domains[domainIndex]);

  const baselineFractions = AXES.map((axis, i) => fractionFor(baseline[axis.key] as number, i));
  const latestFractions = AXES.map((axis, i) => fractionFor(latest[axis.key] as number, i));
  const baselinePoints = baselineFractions.map((f, i) => pointAtFraction(i, f));
  const latestPoints = latestFractions.map((f, i) => pointAtFraction(i, f));

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} role="img" aria-label="Srovnání InBody měření">
      {RINGS.map((f) => (
        <Polygon
          key={f}
          sides={AXES.length}
          size={radius * f}
          center={center}
          rotate={ROTATE}
          fill="none"
          stroke="var(--border)"
          strokeWidth={1}
        />
      ))}

      {spokes.map((p, i) => (
        <line key={i} x1={center.x} y1={center.y} x2={p.x} y2={p.y} stroke="var(--border)" strokeWidth={1} />
      ))}

      {showRangeTicks &&
        ranges.map((range, i) => {
          if (range === null) return null;
          const domain = domains[i];
          const minFraction = inbodyAxisFraction(range.min, domain);
          // Open-ended (Svaly: no published ceiling, more is simply
          // better) runs the thick segment all the way to the outer
          // ring instead of stopping at a boundary that doesn't exist —
          // and skips the tick mark it would otherwise need there.
          const maxFraction = range.max !== null ? inbodyAxisFraction(range.max, domain) : 1;
          const [x1, y1] = pointAtFraction(i, minFraction);
          const [x2, y2] = pointAtFraction(i, maxFraction);
          const tickMin = tickAt(i, minFraction, tickHalfLength);
          const tickMax = range.max !== null ? tickAt(i, maxFraction, tickHalfLength) : null;
          return (
            <g key={`tick-${AXES[i].key}`} stroke="var(--foreground)" strokeOpacity={0.5}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={4} strokeLinecap="round" />
              <line x1={tickMin[0][0]} y1={tickMin[0][1]} x2={tickMin[1][0]} y2={tickMin[1][1]} strokeWidth={2} />
              {tickMax && (
                <line x1={tickMax[0][0]} y1={tickMax[0][1]} x2={tickMax[1][0]} y2={tickMax[1][1]} strokeWidth={2} />
              )}
            </g>
          );
        })}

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
        <circle key={`l-${axis.key}`} cx={latestPoints[i][0]} cy={latestPoints[i][1]} r={3} fill="var(--foreground)" />
      ))}

      {AXES.map((axis, i) => {
        const p = labelPoints[i];
        const dx = p.x - center.x;
        const textAnchor = dx > 8 ? "start" : dx < -8 ? "end" : "middle";
        const latestValue = formatAxisValue(latest[axis.key] as number, axis.unit);
        return (
          <text key={axis.key} x={p.x} y={p.y} textAnchor={textAnchor}>
            <tspan x={p.x} dy="-4" dominantBaseline="middle" className={labelClassName}>
              {axis.label}
            </tspan>
            <tspan x={p.x} dy="13" dominantBaseline="middle" className={valueClassName}>
              {latestValue}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

const COMPACT_GEOMETRY = buildGeometry(330, 98, 18);
const EXPANDED_GEOMETRY = buildGeometry(520, 165, 30);

// The pick list shared by both "Na začátku" and "Teď" dropdowns — by
// measurement order ("1. měření", ...) rather than the date, which reads
// faster than parsing two nearby dates against each other; the actual date
// is still there underneath, just secondary. The dropdown's own current
// selection stays in the list (checkmarked, not hidden) so it's clear what
// you're looking at; `otherIndex` — the other side's current selection —
// is still excluded, so the two can never end up pointing at the same
// measurement.
function MeasurementOptions({
  data,
  currentIndex,
  otherIndex,
  onSelect,
}: {
  data: RadarMeasurement[];
  currentIndex: number;
  otherIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <>
      {data.map(
        (m, i) =>
          i !== otherIndex && (
            <DropdownMenuItem
              key={m.id}
              onClick={() => onSelect(i)}
              className="flex-col items-start gap-0"
            >
              <span className="flex w-full items-center gap-1.5">
                {i + 1}. měření
                {i === data.length - 1 && " (nejnovější)"}
                {i === 0 && " (nejstarší)"}
                {i === currentIndex && <Check className="ml-auto size-3.5 shrink-0" />}
              </span>
              <span className="text-xs text-muted-foreground">
                ({formatShortDate(m.measuredAt)})
              </span>
            </DropdownMenuItem>
          )
      )}
    </>
  );
}

// One row of the expanded view's right-hand explanation panel: the axis's
// current (and, when comparing, starting) value plus its recommended range
// in plain numbers — the tick marks on the chart show *where*, this says
// *what*.
function AxisExplanation({
  axis,
  range,
  baseline,
  latest,
  comparing,
}: {
  axis: (typeof AXES)[number];
  range: RecommendedRange | null;
  baseline: RadarMeasurement;
  latest: RadarMeasurement;
  comparing: boolean;
}) {
  const latestValue = formatAxisValue(latest[axis.key] as number, axis.unit);
  const baselineValue = formatAxisValue(baseline[axis.key] as number, axis.unit);

  return (
    <div className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
      <span className="font-medium text-foreground">{axis.label}</span>
      <span className="text-sm text-muted-foreground">
        Teď: <span className="font-medium text-foreground">{latestValue}</span>
        {comparing && (
          <>
            {" "}
            · na začátku: <span className="text-foreground">{baselineValue}</span>
          </>
        )}
      </span>
      {range && (
        <span className="text-xs text-muted-foreground">
          Doporučeno{" "}
          {range.max !== null
            ? `${formatAxisValue(range.min, axis.unit)}–${formatAxisValue(range.max, axis.unit)}`
            : `> ${formatAxisValue(range.min, axis.unit)}`}
          {range.ideal !== undefined && `, ideál ${formatAxisValue(range.ideal, axis.unit)}`}
        </span>
      )}
    </div>
  );
}

// A compact "shape" comparison, not a time series — this is what a radar
// chart is actually good for: a handful of already-comparable axes, two
// snapshots. Every axis sits on a fixed, published (or well-established
// consumer-fitness) scale — the shape means the same thing for every
// client. Svaly and Voda are shown as % of body weight (see
// buildRadarMeasurements), the same figure InBody itself reports them as,
// not raw kg/l — a universal kg/l number means nothing across different
// body sizes, same reason body-fat-% has always been a %. The chart's three
// background rings are tuned per axis (getInbodyAxisDomains) purely to keep
// the *shape* readable — they are not the trainer's actually-published
// recommended range. That range (getRecommendedRanges) is shown separately,
// as tick marks positioned by feeding its numbers through the same per-axis
// domain (see inbodyAxisFraction) — deliberately independent of the ring
// anchors, so correcting one never silently drags the other along. Grid
// rings/spokes come from visx's Polygon (regular hexagon at a given size);
// the two data shapes are Polygon with explicit points, since their
// vertices aren't evenly spaced.
//
// Clicking the chart (only when showLegend — the compact dashboard preview
// stays inert, it already sits inside its own link) opens the same shape
// enlarged in a dialog, this time with the recommended-range tick marks
// switched on and a right-hand panel spelling out every axis's numbers —
// the compact view stays clean, the enlarged one is where you actually
// read it.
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
  const [open, setOpen] = useState(false);
  // Which measurements stand in for "Na začátku" / "Teď" in the enlarged
  // dialog — null means the actual first / most recent one (the default
  // everywhere else, including the compact preview, which always shows
  // those two regardless of what's picked here).
  const [baselineSelection, setBaselineSelection] = useState<number | null>(null);
  const [latestSelection, setLatestSelection] = useState<number | null>(null);

  if (measurements.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        Zatím žádná data.
      </div>
    );
  }

  const data = buildRadarMeasurements(measurements);
  const age = birthDate ? differenceInYears(new Date(), new Date(birthDate)) : null;

  const resolveIndex = (selection: number | null, fallback: number) =>
    selection !== null && selection >= 0 && selection < data.length ? selection : fallback;
  const baselineIndex = resolveIndex(baselineSelection, 0);
  const latestIndex = resolveIndex(latestSelection, data.length - 1);
  const baseline = data[baselineIndex];
  const latest = data[latestIndex];
  const isBaselineActual = baselineIndex === 0;
  const isLatestActual = latestIndex === data.length - 1;
  const comparing = data.length > 1;

  const domains = getInbodyAxisDomains(sex, age, data);
  const ranges = getRecommendedRanges(sex, age);

  const legendRow = comparing && (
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
  );

  // Same as legendRow, but "Teď" is a dropdown — lets you swap in any other
  // measurement as the shape being compared against the baseline, without
  // touching the compact preview (that one always shows the real latest).
  const dialogLegendRow = comparing && (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-full border border-input px-2 py-0.5 hover:bg-muted"
            />
          }
        >
          <span className="size-2 rounded-full border border-muted-foreground/60" aria-hidden />
          {isBaselineActual ? "Na začátku" : "Vybráno"} ({formatShortDate(baseline.measuredAt)})
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <MeasurementOptions
            data={data}
            currentIndex={baselineIndex}
            otherIndex={latestIndex}
            onSelect={setBaselineSelection}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-full border border-input px-2 py-0.5 hover:bg-muted"
            />
          }
        >
          <span className="size-2 rounded-full bg-foreground" aria-hidden />
          {isLatestActual ? "Teď" : "Vybráno"} ({formatShortDate(latest.measuredAt)})
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <MeasurementOptions
            data={data}
            currentIndex={latestIndex}
            otherIndex={baselineIndex}
            onSelect={setLatestSelection}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  const compactChart = (
    <div className="flex flex-col items-center gap-2">
      {showLegend && legendRow}
      <RadarSvg
        geometry={COMPACT_GEOMETRY}
        domains={domains}
        ranges={ranges}
        baseline={baseline}
        latest={latest}
        comparing={comparing}
        showRangeTicks={false}
        tickHalfLength={7}
        labelClassName="fill-muted-foreground text-xs font-medium"
        valueClassName="fill-foreground text-[11px] font-semibold"
        className="w-full max-w-xs"
      />
    </div>
  );

  if (!showLegend) return compactChart;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setBaselineSelection(null);
          setLatestSelection(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <button
            type="button"
            className="w-full cursor-zoom-in appearance-none border-0 bg-transparent p-0 text-left"
          />
        }
        aria-label="Zvětšit graf srovnání"
      >
        {compactChart}
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl lg:max-w-4xl">
        <DialogClose
          render={<Button variant="ghost" size="icon-sm" className="absolute top-2 left-2" />}
        >
          <ArrowLeft />
          <span className="sr-only">Zpět</span>
        </DialogClose>
        <DialogTitle className="pt-8 text-center sm:pt-0 sm:pl-9 sm:text-left">
          Srovnání InBody měření
        </DialogTitle>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[auto_auto] md:items-center md:justify-center">
          <div className="flex flex-col items-center gap-3">
            {dialogLegendRow}
            <RadarSvg
              geometry={EXPANDED_GEOMETRY}
              domains={domains}
              ranges={ranges}
              baseline={baseline}
              latest={latest}
              comparing={comparing}
              showRangeTicks
              tickHalfLength={9}
              labelClassName="fill-muted-foreground text-sm font-medium"
              valueClassName="fill-foreground text-sm font-semibold"
              className="w-full max-w-lg"
            />
            <p className="max-w-sm text-center text-xs text-muted-foreground">
              Zesílený úsek paprsku značí doporučené rozmezí (u Svalů bez
              horní hranice — jede až na kraj, čím víc, tím líp); prostřední
              kroužek je ideální hodnota.
            </p>
          </div>
          <div className="flex w-64 flex-col divide-y divide-border">
            {AXES.map((axis, i) => (
              <AxisExplanation
                key={axis.key}
                axis={axis}
                range={ranges[i]}
                baseline={baseline}
                latest={latest}
                comparing={comparing}
              />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
