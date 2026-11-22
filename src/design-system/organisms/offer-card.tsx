import type * as React from "react"

import { Eyebrow } from "@/design-system/atoms/eyebrow"
import { Price } from "@/design-system/atoms/price"
import { Card } from "@/design-system/molecules/card"
import { FeatureList } from "@/design-system/molecules/feature-list"
import { cn } from "@/lib/utils"

type OfferVariant = { label: string; price: string }

/** How the card's one action button looks: the card decides, the page only supplies the action. */
type OfferActionStyle = { variant: "default" | "outline"; size: "xl" }

type OfferCardProps = {
  name: string
  description?: React.ReactNode
  /** The offer you most want to sell: „Oblíbené“ above the name and a filled action button. */
  popular?: boolean
  /** Next to the name, top right, e.g. the „Jak to probíhá“ button. */
  aside?: React.ReactNode
  /** What's included, a check list. */
  includes?: string[]
  /** Extra price lines (packages, a variant): label left, price right. */
  variants?: OfferVariant[]
  /** The headline price, e.g. „2 990 Kč“ or „od 3 325 Kč“. */
  price: string
  /** Under the price, e.g. „/ trénink cca 75 min“. */
  unit?: string
  /**
   * The one action, bottom right next to the price. Gets the button style to use (filled on a
   * popular card, outline otherwise, always `xl`), so every card's button looks the same; the
   * page only picks the action and its label: „Objednat“, „Domluvit“, „Zjistit víc“, „Koupit poukaz“.
   */
  action: (button: OfferActionStyle) => React.ReactNode
  /** Anything between the header and the list, e.g. a „Ukázka plánu“ link. */
  extra?: React.ReactNode
  /** A picture at the top of the card (an app screenshot). */
  media?: React.ReactNode
  /** A photo beside the content, filling the card's height (featured offer). */
  sideMedia?: React.ReactNode
  /** `featured`: bigger name and price, for the service's main offer on its page. */
  size?: "default" | "featured"
  /** Two columns from lg: text left, price and button right. */
  wide?: boolean
  className?: string
}

/**
 * A service you can order: name, description, what's included, variant prices and the price with
 * the order button at the bottom. One shape for the price list, the service pages and ordering in
 * the client zone; only the size and the optional pictures change.
 */
function OfferCard({
  name,
  description,
  popular = false,
  aside,
  includes,
  variants,
  price,
  unit,
  action,
  extra,
  media,
  sideMedia,
  size = "default",
  wide = false,
  className,
}: OfferCardProps) {
  const featured = size === "featured"
  return (
    <Card
      data-slot="offer-card"
      className={cn(
        "gap-0 py-0 text-base",
        sideMedia && "grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]",
        className
      )}
    >
      <div
        className={cn(
          "flex flex-1 flex-col gap-4 p-6",
          featured && "gap-5 lg:p-8",
          wide && "lg:grid lg:grid-cols-2 lg:gap-x-10 lg:p-8"
        )}
      >
        {media && <div className="-mx-2 -mt-2">{media}</div>}

        {/* The text keeps its own column, so the aside never has the description running under it. */}
        <div className="flex items-start justify-between gap-8">
          <div className={cn("flex flex-col", featured ? "gap-2" : "gap-1.5")}>
            {popular && <Eyebrow>Oblíbené</Eyebrow>}
            <h3 className={cn("text-balance", featured ? "text-h1" : "text-h2")}>{name}</h3>
            {description && (
              <p className={cn("text-pretty text-muted-foreground", !featured && "text-sm")}>{description}</p>
            )}
          </div>
          {aside}
        </div>

        {extra}

        {includes && includes.length > 0 && <FeatureList items={includes} size="sm" />}

        <div
          className={cn(
            "mt-auto flex flex-col gap-4 pt-2",
            wide && "lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:self-center lg:pt-0"
          )}
        >
          {variants && variants.length > 0 && (
            <ul className="divide-y divide-border/60 border-y border-border/60 text-sm">
              {variants.map((variant) => (
                <li key={variant.label} className="flex items-baseline justify-between gap-4 py-2">
                  <span className="text-muted-foreground">{variant.label}</span>
                  <Price className="shrink-0">{variant.price}</Price>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-end justify-between gap-3">
            {/* The unit always goes under the price, never beside it, so no card wraps differently. */}
            <div className="flex flex-col gap-0.5">
              <Price size={featured ? "2xl" : "lg"}>{price}</Price>
              {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
            </div>
            <div className="shrink-0">{action({ variant: popular ? "default" : "outline", size: "xl" })}</div>
          </div>
        </div>
      </div>

      {sideMedia && <div className="relative min-h-64 bg-muted lg:min-h-full">{sideMedia}</div>}
    </Card>
  )
}

export { OfferCard }
export type { OfferActionStyle, OfferCardProps, OfferVariant }
