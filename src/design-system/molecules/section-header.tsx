import type * as React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type SectionHeaderProps = {
  title: React.ReactNode
  /** „Vše →“ style link to the full list. */
  link?: { href: string; label: React.ReactNode }
  /** Anything else on the right, e.g. a small Button („+ Přidat“). */
  action?: React.ReactNode
  /** Heading level; the look stays `text-h2`. */
  as?: "h2" | "h3"
  className?: string
}

/** A section's heading (`text-h2`) with an optional link to the full list or an action on the right. */
function SectionHeader({ title, link, action, as: Heading = "h2", className }: SectionHeaderProps) {
  return (
    <div data-slot="section-header" className={cn("flex items-center justify-between gap-4", className)}>
      <Heading className="text-h2 text-foreground">{title}</Heading>
      {link && (
        <Link href={link.href} className="shrink-0 rounded-sm text-sm text-muted-foreground hover:text-foreground">
          {link.label}
        </Link>
      )}
      {action}
    </div>
  )
}

export { SectionHeader }
export type { SectionHeaderProps }
