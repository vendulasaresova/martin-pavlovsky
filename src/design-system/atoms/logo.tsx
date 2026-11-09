import type * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The „Martin Pavlovský“ wordmark: the heading font (Bricolage Grotesque), uppercase, spaced out.
 * One definition for the site header, its mobile menu and the footer. Colour is inherited, so it
 * works on the light page and on a dark band alike.
 */
function Logo({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="logo"
      className={cn("font-heading text-sm font-semibold tracking-eyebrow whitespace-nowrap uppercase", className)}
      {...props}
    >
      Martin Pavlovský
    </span>
  )
}

export { Logo }
