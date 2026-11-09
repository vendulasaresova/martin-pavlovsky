import Link from "next/link"

import { tabClass, tabsListClass } from "@/design-system/molecules/tabs-variants"
import { cn } from "@/lib/utils"

/**
 * Tabs as links: the same look as Tabs, but each tab is a URL (e.g. `?tab=plany`), so the chosen
 * view survives a reload and can be shared. Works in Server Components.
 */
function TabsNav({
  items,
  className,
  ...props
}: {
  items: { label: string; href: string; active: boolean }[]
  "aria-label": string
  className?: string
}) {
  return (
    <nav data-slot="tabs-nav" className={cn(tabsListClass, className)} {...props}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          data-active={item.active ? "" : undefined}
          className={tabClass}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}

export { TabsNav }
