import type { LucideIcon } from "lucide-react"

/** One entry in any of the app's navigations (site header, client zone, admin sidebar). */
export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
}

/**
 * Whether `href` is the current section. A zone's root ("/", "/client", "/admin") matches only
 * itself; anything else also matches its subpages.
 */
export function isActivePath(pathname: string, href: string, { exact = false } = {}) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
}

/** Spread onto the active link so screen readers announce „aktuální stránka“. */
export function currentPageProps(active: boolean) {
  return active ? ({ "aria-current": "page" } as const) : {}
}
