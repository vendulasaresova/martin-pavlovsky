import type { ComponentProps } from "react"
import Link from "next/link"

import { Button } from "@/design-system/atoms/button"
import { cn } from "@/lib/utils"

type LinkButtonProps = Omit<ComponentProps<typeof Button>, "render" | "nativeButton" | "loading"> & {
  href: string
  /** Force external-link behaviour; auto-detected for http(s)/mailto/tel. */
  external?: boolean
  /** Open in a new tab. Defaults to true for http(s) links, false otherwise. */
  newTab?: boolean
  /** Marks a call to action: site/analytics.tsx reports clicks on `data-cta` as `cta_click`. */
  cta?: boolean
}

/**
 * A link that looks like a `Button`, with the same variants and sizes. Internal paths use
 * next/link; http(s) links open in a new tab (`newTab` to override). A trailing chevron (›) nudges right on hover.
 */
function LinkButton({ href, external, newTab, cta, className, ...props }: LinkButtonProps) {
  const isExternal = external ?? /^(https?:|mailto:|tel:)/.test(href)
  const opensNewTab = newTab ?? (isExternal && href.startsWith("http"))
  const ctaProps = cta ? { "data-cta": "" } : {}

  const target = isExternal || opensNewTab ? (
    <a
      href={href}
      {...ctaProps}
      {...(opensNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    />
  ) : (
    <Link href={href} {...ctaProps} />
  )

  return (
    <Button
      nativeButton={false}
      render={target}
      className={cn(
        "[&_.lucide-chevron-right]:transition-transform hover:[&_.lucide-chevron-right]:translate-x-0.5",
        className
      )}
      {...props}
    />
  )
}

export { LinkButton }
export type { LinkButtonProps }
