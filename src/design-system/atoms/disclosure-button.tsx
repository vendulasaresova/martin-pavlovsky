import type { ComponentProps } from "react"
import { ChevronDownIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type DisclosureButtonProps = ComponentProps<"button"> & {
  /** Open state when used on its own. As a `CollapsibleTrigger` render target, Base UI sets it. */
  expanded?: boolean
}

/**
 * Shows or hides more of a list: „Zobrazit další (3)“ / „Zobrazit méně“. Quiet text with a
 * chevron that turns when open. On its own pass `expanded` and `onClick`; with a Collapsible use
 * `<CollapsibleTrigger render={<DisclosureButton />}>Starší plány (2)</CollapsibleTrigger>`.
 */
function DisclosureButton({ expanded, className, children, ...props }: DisclosureButtonProps) {
  return (
    <button
      type="button"
      data-slot="disclosure-button"
      aria-expanded={expanded}
      className={cn(
        "group flex w-fit cursor-pointer items-center gap-1.5 rounded-item text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon
        aria-hidden
        className="size-4 shrink-0 transition-transform duration-200 group-aria-expanded:rotate-180 group-data-[panel-open]:rotate-180"
      />
    </button>
  )
}

export { DisclosureButton }
export type { DisclosureButtonProps }
