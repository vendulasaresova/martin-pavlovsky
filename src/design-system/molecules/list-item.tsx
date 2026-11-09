"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

type ItemListVariant = "cards" | "divided"
const ListContext = React.createContext<ItemListVariant>("cards")

type ItemListProps = React.ComponentProps<"ul"> & {
  /**
   * `cards`: every row its own card (client zone: roomy, easy to tap). `divided`: one card with
   * dividers (admin: dense, more rows per screen). Catalog, R11.
   */
  variant?: ItemListVariant
}

/** A list of `ListItem`s. */
function ItemList({ variant = "cards", className, ...props }: ItemListProps) {
  return (
    <ListContext.Provider value={variant}>
      <ul
        data-slot="item-list"
        data-variant={variant}
        className={cn(
          variant === "cards" ? "flex flex-col gap-2" : "flex flex-col divide-y divide-border rounded-card bg-card px-4 py-1",
          className
        )}
        {...props}
      />
    </ListContext.Provider>
  )
}

type ListItemProps = Omit<React.ComponentProps<"li">, "title"> & {
  /** Left: an IconChip or Avatar. */
  leading?: React.ReactNode
  title: React.ReactNode
  /** Next to the title, e.g. a Badge with the service. */
  meta?: React.ReactNode
  /** Second line: time, detail, count. */
  description?: React.ReactNode
  /** Right: a StatusBadge, a price, actions. */
  trailing?: React.ReactNode
  /** The whole row opens this; shows a chevron when there's no `trailing`. */
  href?: string
  /** The whole row is a button instead (opens a sheet, a detail). With `href`: runs on navigation. */
  onActivate?: () => void
  /** Past or cancelled: grey title and a faded icon. Not lower opacity on the whole row, which took
   *  the description below 4.5:1 contrast. */
  muted?: boolean
}

/**
 * One row of a list: what it is (icon), what it's called and its key detail, and its state or
 * actions on the right. Extra content (a message, an alert) goes in `children`, under the row.
 * With `href` (or `onActivate`) the whole row is a link (or button), while buttons on the right
 * still work on their own.
 */
function ListItem({
  leading,
  title,
  meta,
  description,
  trailing,
  href,
  onActivate,
  muted,
  className,
  children,
  ...props
}: ListItemProps) {
  const variant = React.useContext(ListContext)
  const rowLinkClass = cn(
    "min-w-0 cursor-pointer rounded-item text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-3 focus-visible:after:ring-ring",
    variant === "divided" && "hover:[&_span.font-medium]:underline"
  )
  const main = (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="flex flex-wrap items-center gap-2">
        <span className={cn("text-sm font-medium", muted ? "text-muted-foreground" : "text-foreground")}>{title}</span>
        {meta}
      </span>
      {description && <span className="text-xs text-muted-foreground tabular-nums">{description}</span>}
    </span>
  )

  return (
    <li
      data-slot="list-item"
      className={cn(
        "relative flex flex-col gap-3",
        variant === "cards" ? "rounded-card bg-card p-4" : "py-3",
        variant === "cards" && (href || onActivate) && "cursor-pointer shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg",
        className
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {leading && (muted ? <span className="opacity-60">{leading}</span> : leading)}
          {href ? (
            // Stretched link/button: the whole row is clickable; trailing controls sit above it.
            <Link href={href} onClick={onActivate} className={rowLinkClass}>
              {main}
            </Link>
          ) : onActivate ? (
            <button type="button" onClick={onActivate} className={rowLinkClass}>
              {main}
            </button>
          ) : (
            main
          )}
        </div>
        {trailing ? (
          <div className="relative z-10 flex shrink-0 items-center gap-2">{trailing}</div>
        ) : (
          (href || onActivate) && <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        )}
      </div>
      {children && <div className="relative z-10">{children}</div>}
    </li>
  )
}

export { ItemList, ListItem }
export type { ItemListProps, ListItemProps }
