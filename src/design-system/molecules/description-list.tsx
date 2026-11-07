import type * as React from "react"

import { cn } from "@/lib/utils"

type DescriptionItem = {
  label: React.ReactNode
  value: React.ReactNode
  /** `icon` layout only: shown instead of the visible label (the label stays for screen readers). */
  icon?: React.ReactNode
  /** Emphasize the value, e.g. the price. */
  strong?: boolean
}

type DescriptionListProps = {
  items: DescriptionItem[]
  /**
   * `stacked`: label above value (summaries; `columns={2}` for a grid). `inline`: label left,
   * value right, divided (amounts, order totals). `icon`: an icon instead of the visible label
   * (event facts: when, where, price).
   */
  layout?: "stacked" | "inline" | "icon"
  columns?: 1 | 2
  className?: string
}

/** Pairs of label and value, as a real `<dl>` so screen readers read them together. */
function DescriptionList({ items, layout = "stacked", columns = 1, className }: DescriptionListProps) {
  return (
    <dl
      data-slot="description-list"
      className={cn(
        "text-sm",
        layout === "stacked" && cn("grid gap-4", columns === 2 && "sm:grid-cols-2"),
        layout === "inline" && "flex flex-col divide-y divide-border",
        layout === "icon" && "flex flex-col gap-3",
        className
      )}
    >
      {items.map((item, i) => (
        <div
          key={i}
          className={cn(
            layout === "stacked" && "flex flex-col gap-1",
            layout === "inline" && "flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0",
            layout === "icon" && "flex items-center gap-2.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
          )}
        >
          {layout === "icon" ? (
            <>
              <span aria-hidden className="contents">
                {item.icon}
              </span>
              <dt className="sr-only">{item.label}</dt>
            </>
          ) : (
            <dt className={cn("text-muted-foreground", layout === "stacked" && "text-xs font-medium")}>{item.label}</dt>
          )}
          <dd className={cn("whitespace-pre-line", item.strong && "font-medium", layout === "inline" && "text-right tabular-nums")}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export { DescriptionList }
export type { DescriptionItem, DescriptionListProps }
