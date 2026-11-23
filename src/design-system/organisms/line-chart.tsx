"use client"

import type * as React from "react"
import { LinePath } from "@visx/shape"
import { scaleLinear, scalePoint } from "@visx/scale"
import { curveMonotoneX } from "@visx/curve"
import { format } from "date-fns"
import { cs } from "date-fns/locale"

import { ChartCrosshair, ChartCrosshairDate } from "@/design-system/organisms/chart-crosshair"
import { useChartHover } from "@/hooks/use-chart-hover"
import { cn } from "@/lib/utils"

const WIDTH = 320
const PAD_Y = 10

/** "2026-06-16" → "16. 6." */
function formatShortDate(dateKey: string) {
  return format(new Date(`${dateKey}T00:00:00`), "d. M.", { locale: cs })
}

type LineChartSeries<T> = {
  key: string
  /** Legend text, e.g. „Svalová hmota“. */
  label: string
  value: (point: T, index: number) => number
  /** `dashed`: a reference or secondary line, drawn quieter. */
  style?: "solid" | "dashed"
  /** How a value reads (hover, tooltip, screen reader), e.g. „72,4 kg“. */
  format: (value: number) => string
  /** A reference line (no hover target, no point dots), e.g. the recommended course. */
  reference?: boolean
}

type LineChartProps<T> = {
  data: T[]
  /** The point's date as "YYYY-MM-DD". */
  date: (point: T) => string
  series: LineChartSeries<T>[]
  /** Line above the chart; gets the hovered point (or null) — usually the value or the change. */
  summary?: (hovered: T | null) => React.ReactNode
  /** Show the series legend. Without a summary, the legend shows the hovered values. */
  legend?: boolean
  /** Value range of the y axis. Default: the data's min/max padded by 30 %. */
  yDomain?: [number, number]
  size?: "md" | "lg"
  /** What the chart shows, for screen readers, e.g. „Vývoj hmotnosti“. */
  label: string
  emptyText?: string
  /** Replaces the plain empty sentence, e.g. an `EmptyState variant="placeholder"`. */
  empty?: React.ReactNode
  onHoveredIndexChange?: (index: number | null) => void
  className?: string
}

const STROKE = { solid: "var(--foreground)", dashed: "var(--muted-foreground)" }

function LegendSwatch({ dashed }: { dashed: boolean }) {
  return dashed ? (
    <span className="h-px w-3 border-t border-dashed border-muted-foreground" aria-hidden />
  ) : (
    <span className="h-px w-3 bg-foreground" aria-hidden />
  )
}

/** One legend row: line sample + text per series. */
function ChartLegend({ items }: { items: { key: string; dashed: boolean; content: React.ReactNode }[] }) {
  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.key} className="flex items-center gap-1.5">
          <LegendSwatch dashed={item.dashed} />
          {item.content}
        </span>
      ))}
    </div>
  )
}

/**
 * A bare trend line: no grid, no axis, no fill — the line(s), the first and last date under it,
 * and on hover or touch a crosshair with the value. One or more series share the y axis; a
 * `dashed` series is a quieter second line or a reference. The whole series is also the image's
 * accessible name, so a screen reader gets every value.
 */
function LineChart<T>({
  data,
  date,
  series,
  summary,
  legend = false,
  yDomain,
  size = "md",
  label,
  emptyText = "Zatím žádná data.",
  empty,
  onHoveredIndexChange,
  className,
}: LineChartProps<T>) {
  const height = size === "lg" ? 120 : 96
  const values = data.flatMap((point, i) => series.map((s) => s.value(point, i)))
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max(max - min, 1) * 0.3
  const [y0, y1] = yDomain ?? [min - pad, max + pad]

  const xScale = scalePoint({ domain: data.map(date), range: [4, WIDTH - 4] })
  const yScale = scaleLinear({ domain: [y0, y1], range: [height - PAD_Y, PAD_Y] })
  const xOf = (point: T) => xScale(date(point)) ?? 0

  const { svgRef, hoveredIndex, handleMouseMove, handleMouseLeave, handleTouchMove } = useChartHover(
    data.map(xOf),
    WIDTH,
    onHoveredIndexChange
  )

  if (data.length === 0) {
    if (empty) return <div className={className}>{empty}</div>
    return (
      <div className={cn("flex h-24 items-center justify-center text-sm text-muted-foreground", className)}>
        {emptyText}
      </div>
    )
  }

  const hovered = hoveredIndex !== null ? data[hoveredIndex] : null
  const lastIndex = data.length - 1
  const last = data[lastIndex]
  const measured = series.filter((s) => !s.reference)
  // Draw dashed lines first so solid ones sit on top
  const drawOrder = [...series].sort((a, b) => (a.style === "dashed" ? -1 : 0) - (b.style === "dashed" ? -1 : 0))

  const legendItems = series.map((s) => ({
    key: s.key,
    dashed: s.style === "dashed",
    content:
      hovered && !summary && !s.reference ? (
        <span className="font-medium text-foreground">{s.format(s.value(hovered, hoveredIndex!))}</span>
      ) : (
        s.label
      ),
  }))

  return (
    <div data-slot="line-chart" className={cn("flex flex-col", summary ? "gap-3" : "gap-2", className)}>
      {(summary || legend) && (
        <div className="flex items-center justify-between gap-3">
          {summary && <div className="text-sm text-muted-foreground">{summary(hovered)}</div>}
          {legend && <ChartLegend items={legendItems} />}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${height}`}
          preserveAspectRatio="none"
          className={cn("w-full cursor-crosshair touch-pan-y", size === "lg" ? "h-28" : "h-24")}
          role="img"
          aria-label={`${label}: ${data
            .map((point, i) => `${formatShortDate(date(point))} ${measured.map((s) => s.format(s.value(point, i))).join(", ")}`)
            .join("; ")}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
        >
          {drawOrder.map((s) => {
            const dashed = s.style === "dashed"
            return (
              <LinePath
                key={s.key}
                data={data}
                x={xOf}
                y={(point, i) => yScale(s.value(point, i))}
                curve={curveMonotoneX}
                stroke={STROKE[dashed && !s.reference ? "dashed" : "solid"]}
                strokeWidth={s.reference ? 1.25 : 1.5}
                strokeDasharray={dashed ? (s.reference ? "4 4" : "3 3") : undefined}
                strokeOpacity={s.reference ? 0.7 : undefined}
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
          {measured.map((s) =>
            data.map((point, i) => (
              <circle key={`${s.key}-${date(point)}`} cx={xOf(point)} cy={yScale(s.value(point, i))} r={7} fill="transparent">
                <title>{`${formatShortDate(date(point))}: ${s.label.toLowerCase()} ${s.format(s.value(point, i))}`}</title>
              </circle>
            ))
          )}
          {measured.map((s) => (
            <circle
              key={`${s.key}-last`}
              cx={xOf(last)}
              cy={yScale(s.value(last, lastIndex))}
              r={2.5}
              fill={STROKE[s.style === "dashed" ? "dashed" : "solid"]}
            />
          ))}
          {hovered && (
            <>
              {measured.map((s) => (
                <circle
                  key={`${s.key}-hover`}
                  cx={xOf(hovered)}
                  cy={yScale(s.value(hovered, hoveredIndex!))}
                  r={3}
                  fill={STROKE[s.style === "dashed" ? "dashed" : "solid"]}
                />
              ))}
              <ChartCrosshair x={xOf(hovered)} height={height} />
            </>
          )}
        </svg>
        <div className="relative">
          <div className={cn("flex justify-between text-2xs text-muted-foreground", hovered && "invisible")}>
            <span>{formatShortDate(date(data[0]))}</span>
            {data.length > 1 && <span>{formatShortDate(date(last))}</span>}
          </div>
          {hovered && (
            <ChartCrosshairDate xPercent={(xOf(hovered) / WIDTH) * 100} label={formatShortDate(date(hovered))} />
          )}
        </div>
      </div>
    </div>
  )
}

export { ChartLegend, LineChart, formatShortDate }
export type { LineChartProps, LineChartSeries }
