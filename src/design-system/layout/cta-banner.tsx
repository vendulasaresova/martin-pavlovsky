import type * as React from "react"

import { pageContainerVariants } from "@/design-system/layout/page-container"
import { cn } from "@/lib/utils"

/**
 * The dark closing band of a web page: a title, one sentence and the buttons (inverse variants).
 * The web's default booking banner is `BookingCtaBanner` (components/site).
 */
function CtaBanner({
  title,
  description,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  /** Buttons, `variant="inverse"` / `"inverse-ghost"`. */
  children?: React.ReactNode
}) {
  return (
    <section data-slot="cta-banner" className="bg-inverse text-inverse-foreground">
      <div
        className={cn(
          pageContainerVariants({ layout: "plain" }),
          "flex flex-col items-center gap-6 py-12 text-center sm:py-16"
        )}
      >
        <h2 className="max-w-xl text-headline">{title}</h2>
        {description && <p className="max-w-md text-pretty opacity-70">{description}</p>}
        {children && <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-3">{children}</div>}
      </div>
    </section>
  )
}

export { CtaBanner }
