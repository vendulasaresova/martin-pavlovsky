import type * as React from "react"
import Link from "next/link"
import { ChevronRight, Clock } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * A table of contents for long-form reading (Průvodce výživou, later any guide or blog): the
 * articles of one part stacked in a single card, divided by hairlines, each row numbered like a
 * book's contents. For bookings, orders and other records use `ItemList` / `ListItem`.
 */
function ArticleList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="article-list"
      className={cn("flex flex-col divide-y divide-border overflow-hidden rounded-card bg-card ring-1 ring-foreground/5", className)}
      {...props}
    />
  )
}

type ArticleListItemProps = {
  href: string
  /** Position in the whole guide, shown as „01“. */
  number: number
  title: React.ReactNode
  /** One sentence on what the article covers. */
  description?: React.ReactNode
  /** Reading time in minutes. */
  minutes?: number
}

/** One article row: number, title and its one-line summary, reading time, chevron. The whole row links. */
function ArticleListItem({ href, number, title, description, minutes }: ArticleListItemProps) {
  return (
    <li data-slot="article-list-item">
      <Link
        href={href}
        className="group flex items-start gap-4 px-5 py-4 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 sm:items-center"
      >
        <span className="w-6 shrink-0 pt-0.5 text-sm text-muted-foreground tabular-nums sm:pt-0">
          {String(number).padStart(2, "0")}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-h3 text-foreground">{title}</span>
          {description && <span className="text-sm text-muted-foreground">{description}</span>}
          {minutes != null && (
            <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground sm:hidden">
              <Clock className="size-3.5" strokeWidth={1.75} aria-hidden />~{minutes} min čtení
            </span>
          )}
        </span>
        {minutes != null && (
          <span className="hidden shrink-0 items-center gap-1 text-xs text-muted-foreground sm:flex">
            <Clock className="size-3.5" strokeWidth={1.75} aria-hidden />~{minutes} min
          </span>
        )}
        <ChevronRight
          className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 sm:mt-0"
          aria-hidden
        />
      </Link>
    </li>
  )
}

export { ArticleList, ArticleListItem }
export type { ArticleListItemProps }
