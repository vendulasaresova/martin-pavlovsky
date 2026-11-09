// Plain module (no "use client"): the tab look for Tabs (client, switches panels) and TabsNav
// (server-safe links, the view kept in the URL). One look for both.
const tabsListClass = "inline-flex w-fit items-center gap-6 border-b border-border"

const tabClass =
  "relative -mb-px inline-flex items-center justify-center gap-1.5 border-b-2 border-transparent px-0.5 pb-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none select-none transition-colors hover:text-foreground data-active:border-foreground data-active:text-foreground focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"

export { tabClass, tabsListClass }
