import type * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const pageContainerVariants = cva("mx-auto w-full px-(--page-pad-x)", {
  variants: {
    size: {
      default: "max-w-(--page-max)",
      // A single form on its own page (Nový klient, Nová přednáška)
      narrow: "max-w-md",
    },
    layout: {
      // A page: sections stacked with the zone's gap and top/bottom padding
      stack: "flex flex-col gap-(--page-gap) py-(--page-pad-y) sm:py-(--page-pad-y-sm)",
      // Width and side padding only: a web band's inner container, a header row
      plain: "",
    },
  },
  defaultVariants: { size: "default", layout: "stack" },
})

/**
 * The frame of a page: width, gap between sections and padding, all taken from the zone
 * (data-zone on the zone's layout, tokens/layout.css). Pages don't set their own width or rhythm.
 * `size="narrow"` for a page that is one form. `layout="plain"` for width only (web bands, headers).
 */
function PageContainer({
  size,
  layout,
  className,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof pageContainerVariants>) {
  return <div data-slot="page-container" className={cn(pageContainerVariants({ size, layout }), className)} {...props} />
}

export { PageContainer, pageContainerVariants }
