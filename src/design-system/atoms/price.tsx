import type * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Small prices (lists, panels, variant rows) stay in the body font; only the big headline prices
// on offer cards and the price list (24 px and up) take the heading font.
const priceVariants = cva("font-medium tracking-tight tabular-nums", {
  variants: {
    size: {
      inherit: "",
      sm: "text-sm",
      md: "text-lg",
      lg: "font-heading text-2xl",
      xl: "font-heading text-3xl",
      "2xl": "font-heading text-4xl",
    },
  },
  defaultVariants: { size: "inherit" },
})

/**
 * A product or service price („2 990 Kč“, „Zdarma“) with tabular figures. `size`: `inherit`
 * (takes the surrounding text size), `sm` 14 px, `md` 18 px in body font; `lg` 24, `xl` 30,
 * `2xl` 36 px in the heading font, for the big prices on offer cards and the price list. Not for
 * amounts inside a sentence, totals or payment history.
 */
function Price({
  className,
  size,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof priceVariants>) {
  return <span data-slot="price" className={cn(priceVariants({ size }), className)} {...props} />
}

export { Price, priceVariants }
