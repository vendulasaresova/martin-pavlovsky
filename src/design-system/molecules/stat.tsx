import type * as React from "react"

import { cn } from "@/lib/utils"

type StatProps = {
  value: React.ReactNode
  label: React.ReactNode
  /** A second quiet line, e.g. „−4 oproti minulému měsíci“. */
  caption?: React.ReactNode
  /** `lg` for a hero summary (client dashboard), `md` everywhere else. */
  size?: "md" | "lg"
  className?: string
}

/**
 * A number with its label: „60 dní v programu“, „12 140 CZK celkem přijato“. Readable on a normal
 * card and on the dark `Card variant="inverse"`. Several side by side: `StatGroup`.
 */
function Stat({ value, label, caption, size = "md", className }: StatProps) {
  const quiet = "text-xs text-muted-foreground in-data-[variant=inverse]:text-primary-foreground/60"
  return (
    <div data-slot="stat" className={cn("flex flex-col gap-0.5", className)}>
      <span className={cn("font-semibold tracking-tight tabular-nums", size === "lg" ? "text-3xl" : "text-2xl")}>
        {value}
      </span>
      <span className={quiet}>{label}</span>
      {caption && <span className={quiet}>{caption}</span>}
    </div>
  )
}

/** A row of stats that wraps on a phone. */
function StatGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="stat-group" className={cn("flex flex-wrap items-start gap-x-8 gap-y-4", className)} {...props} />
}

export { Stat, StatGroup }
export type { StatProps }
