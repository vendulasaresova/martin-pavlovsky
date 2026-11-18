import type * as React from "react"

import { Eyebrow } from "@/design-system/atoms/eyebrow"
import { pageContainerVariants } from "@/design-system/layout/page-container"
import { cn } from "@/lib/utils"

/** Top of a web page: eyebrow, the page title (`text-display`), a lead and optional actions. One per page. */
function PageHero({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string
  title: React.ReactNode
  lead?: React.ReactNode
  /** Buttons under the lead. */
  children?: React.ReactNode
}) {
  return (
    <section data-slot="page-hero" className="border-b border-border/60">
      <div className={cn(pageContainerVariants({ layout: "plain" }), "pt-10 pb-10 sm:pt-12 sm:pb-12")}>
        {/* Wide enough for a one-sentence lead to stay on one line on a
            computer, still far from the full page width. */}
        <div className="flex max-w-4xl flex-col gap-5">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="text-display">{title}</h1>
          {lead && <p className="text-lg text-pretty text-muted-foreground">{lead}</p>}
          {children && <div className="mt-2 flex flex-wrap items-center gap-3">{children}</div>}
        </div>
      </div>
    </section>
  )
}

export { PageHero }
