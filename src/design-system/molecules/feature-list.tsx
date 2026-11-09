import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * „What you get“: a list with a check in front of each line. `size="sm"` for inside a card
 * (OfferCard), the default for a web band.
 */
function FeatureList({
  items,
  size = "default",
  className,
}: {
  items: string[]
  size?: "default" | "sm"
  className?: string
}) {
  return (
    <ul
      data-slot="feature-list"
      className={cn(
        "flex flex-col text-muted-foreground",
        size === "sm" ? "gap-2 text-sm" : "gap-3",
        className
      )}
    >
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground" />
          <span className="text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export { FeatureList }
