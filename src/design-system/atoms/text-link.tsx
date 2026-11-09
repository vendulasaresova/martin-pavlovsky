import type * as React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type TextLinkProps = Omit<React.ComponentProps<"a">, "href"> & {
  href: string
  /**
   * `inline`: inside a sentence — underlined, in the text's own color. `quiet`: a standalone
   * secondary link („Vše“, „Zapomenuté heslo?“) — muted, darkens on hover.
   */
  variant?: "inline" | "quiet"
  /** Open in a new tab. Defaults to true for http(s) links. */
  newTab?: boolean
}

/**
 * A link in content, as text (for a link that looks like a button use `LinkButton`). Internal
 * paths use next/link; http(s), mailto and tel use a plain anchor.
 */
function TextLink({ href, variant = "inline", newTab, className, ...props }: TextLinkProps) {
  const external = /^(https?:|mailto:|tel:)/.test(href)
  const opensNewTab = newTab ?? href.startsWith("http")
  const classes = cn(
    "rounded-item outline-none focus-visible:ring-3 focus-visible:ring-ring",
    variant === "inline"
      ? "underline underline-offset-4 hover:text-foreground"
      : "text-muted-foreground transition-colors hover:text-foreground",
    className
  )
  const tab = opensNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {}
  return external || opensNewTab ? (
    <a data-slot="text-link" href={href} className={classes} {...tab} {...props} />
  ) : (
    <Link data-slot="text-link" href={href} className={classes} {...props} />
  )
}

export { TextLink }
export type { TextLinkProps }
