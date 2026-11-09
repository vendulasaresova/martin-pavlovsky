import type * as React from "react"

import { Price } from "@/design-system/atoms/price"
import { cn } from "@/lib/utils"

/**
 * What the order costs, just before confirming it: the price centred in a dashed box, an optional
 * control under it (full price or deposit) and a short caption („platí 6 měsíců od zaplacení“).
 * The dashed edge marks it as a summary, not a card you can click.
 */
function PriceSummary({
  price,
  caption,
  children,
  className,
}: {
  /** Formatted price, e.g. „3 490 Kč“. */
  price: string
  caption?: React.ReactNode
  /** A control between the price and the caption, e.g. a ToggleGroup. */
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      data-slot="price-summary"
      className={cn("flex flex-col items-center gap-3 rounded-card border border-dashed p-4 text-center", className)}
    >
      <Price size="md" className="text-foreground">
        {price}
      </Price>
      {children}
      {caption && <p className="text-xs text-muted-foreground">{caption}</p>}
    </div>
  )
}

export { PriceSummary }
