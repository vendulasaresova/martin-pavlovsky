"use client"

import * as React from "react"

import { DisclosureButton } from "@/design-system/atoms/disclosure-button"
import { cn } from "@/lib/utils"

type DataTableColumn = {
  header: React.ReactNode
  /** `end` for numbers and row actions. Default: the first column `start`, the rest `end`. */
  align?: "start" | "end"
  /** Quieter text, e.g. a free-form note. */
  muted?: boolean
}

type DataTableRow = { key: string; cells: React.ReactNode[]; muted?: boolean }

type DataTableProps = {
  /** A plain string is just the header, with the default alignment. */
  columns: (DataTableColumn | string)[]
  rows: DataTableRow[]
  /** Show only this many rows at first; the rest behind „Zobrazit …“. */
  initialVisible?: number
  /** Rows are newest first, so the hidden ones are „starší“ (older); otherwise „další“. */
  history?: boolean
  /** Name of the table for screen readers, e.g. „Historie vážení“. */
  caption?: string
  className?: string
}

/**
 * A compact table of values: label column first, numbers right-aligned in tabular figures.
 * With `initialVisible`, older rows stay in the table but collapsed (zero height, not
 * focusable), so the columns don't jump when they're revealed.
 */
function DataTable({ columns, rows, initialVisible, history = false, caption, className }: DataTableProps) {
  const [expanded, setExpanded] = React.useState(false)
  const cols: DataTableColumn[] = columns.map((col, i) => {
    const align = i === 0 ? "start" : "end"
    return typeof col === "string" ? { header: col, align } : { align, ...col }
  })

  const limit = initialVisible && !expanded ? initialVisible : rows.length
  const lastVisible = Math.min(limit, rows.length) - 1
  const hiddenCount = rows.length - (initialVisible ?? rows.length)
  const id = React.useId()

  const cellPad = "px-2 first:pl-0 last:pr-0"
  return (
    <div data-slot="data-table" className={cn("flex flex-col gap-2", className)}>
      <div className="overflow-x-auto">
        <table id={id} className="w-full text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b">
              {cols.map((col, i) => (
                <th
                  key={i}
                  scope="col"
                  className={cn(
                    "py-2 text-xs font-medium whitespace-nowrap text-muted-foreground",
                    cellPad,
                    col.align === "end" ? "text-right" : "text-left"
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => {
              const collapsed = rowIndex > lastVisible
              return (
                <tr
                  key={row.key}
                  inert={collapsed}
                  aria-hidden={collapsed || undefined}
                  className={cn(rowIndex < lastVisible && "border-b", row.muted && "text-muted-foreground")}
                >
                  {row.cells.map((cell, i) => (
                    <td
                      key={i}
                      className={cn(
                        collapsed ? "py-0" : "py-2",
                        cellPad,
                        cols[i]?.align === "end" ? "text-right tabular-nums whitespace-nowrap" : "text-left",
                        cols[i]?.muted && "text-muted-foreground"
                      )}
                    >
                      {/* Collapsed rows keep their content (for column widths) but take no space */}
                      {collapsed ? <div className="invisible h-0 overflow-hidden">{cell}</div> : cell}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {initialVisible !== undefined && hiddenCount > 0 && (
        <DisclosureButton aria-controls={id} expanded={expanded} onClick={() => setExpanded((v) => !v)}>
          {history
            ? expanded
              ? "Skrýt starší"
              : `Zobrazit starší (${hiddenCount})`
            : expanded
              ? "Zobrazit méně"
              : `Zobrazit další (${hiddenCount})`}
        </DisclosureButton>
      )}
    </div>
  )
}

export { DataTable }
export type { DataTableColumn, DataTableProps, DataTableRow }
