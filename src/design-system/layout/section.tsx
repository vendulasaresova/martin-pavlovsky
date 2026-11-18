import type * as React from "react"

import { Eyebrow } from "@/design-system/atoms/eyebrow"
import { pageContainerVariants } from "@/design-system/layout/page-container"
import { cn } from "@/lib/utils"

/**
 * A band of a web page: optional eyebrow, title (`text-headline`) and description, then content.
 * A hairline under it gives the page its rhythm; `bordered={false}` for a band that separates
 * itself another way. `action` sits next to the title, e.g. „Vše →“.
 */
function Section({
  id,
  eyebrow,
  title,
  description,
  action,
  children,
  className,
  bordered = true,
}: {
  id?: string
  eyebrow?: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  children?: React.ReactNode
  className?: string
  bordered?: boolean
}) {
  const hasHeader = eyebrow || title || description || action
  return (
    <section
      data-slot="section"
      id={id}
      className={cn(
        bordered && "border-b border-border/60",
        // Straight under a PageHero the band starts closer: the hero's own
        // hairline already separates them, and the full top padding left the
        // page's content starting half a screen down.
        "[[data-slot=page-hero]+&]:*:pt-10 sm:[[data-slot=page-hero]+&]:*:pt-12",
        className
      )}
    >
      <div className={cn(pageContainerVariants({ layout: "plain" }), "py-12 sm:py-16")}>
        {hasHeader && (
          <div className="mb-10 flex flex-wrap items-start justify-between gap-4">
            <div className="flex max-w-2xl flex-col gap-3">
              {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
              {title && <h2 className="text-headline">{title}</h2>}
              {description && <p className="text-lg text-pretty text-muted-foreground">{description}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}

export { Section }
