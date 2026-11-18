"use client"

import * as React from "react"
import type { ReactNode } from "react"
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import { ChevronDownIcon, Plus } from "lucide-react"

import { cn } from "@/lib/utils"

type AccordionVariant = "card" | "web"

const VariantContext = React.createContext<AccordionVariant>("card")

/**
 * Sections that open in place. `variant`: `card` (default; each item a white card with a
 * chevron, for the client zone and admin) or `web` (rows divided by hairlines, a large label and a
 * round plus that turns into a cross, for the public site: FAQ, list of services).
 */
function Accordion({
  variant = "card",
  className,
  ...props
}: AccordionPrimitive.Root.Props & { variant?: AccordionVariant }) {
  return (
    <VariantContext.Provider value={variant}>
      <AccordionPrimitive.Root
        data-slot="accordion"
        data-variant={variant}
        className={cn(
          // Hairlines only between rows, none above the first or below the
          // last: the surrounding Section already draws its own.
          variant === "web" && "divide-y divide-border/60",
          className
        )}
        {...props}
      />
    </VariantContext.Provider>
  )
}

function AccordionItem({
  className,
  ...props
}: AccordionPrimitive.Item.Props) {
  const variant = React.useContext(VariantContext)
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn(
        variant === "card" && "overflow-hidden rounded-box bg-card ring-1 ring-foreground/10",
        // No line above the first web row any more, so its top padding
        // would only add empty space under the section's own padding.
        variant === "web" && "first:[&_[data-slot=accordion-trigger]]:pt-0",
        className
      )}
      {...props}
    />
  )
}

function AccordionTrigger({
  className,
  children,
  actions,
  ...props
}: AccordionPrimitive.Trigger.Props & {
  // Rendered as a sibling of the trigger button itself, not inside it —
  // AccordionPrimitive.Trigger is a real <button>, so an interactive
  // action (e.g. a "Dopočítat" button) can't nest inside it without
  // invalid HTML and without also toggling the accordion on every click.
  actions?: ReactNode
}) {
  const variant = React.useContext(VariantContext)

  if (variant === "web") {
    return (
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger
          data-slot="accordion-trigger"
          className={cn(
            "group/accordion-trigger flex w-full cursor-pointer items-center gap-4 rounded-control py-5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:gap-5 sm:py-6",
            className
          )}
          {...props}
        >
          <span className="flex flex-1 items-center gap-4 text-h2 text-balance sm:gap-5">{children}</span>
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground ring-1 ring-foreground/15 transition-[transform,color,box-shadow] duration-300 ease-out group-hover/accordion-trigger:text-foreground group-hover/accordion-trigger:ring-foreground/30 group-data-[panel-open]/accordion-trigger:rotate-45 group-data-[panel-open]/accordion-trigger:text-foreground"
          >
            <Plus className="size-4" strokeWidth={2} />
          </span>
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
    )
  }

  return (
    <AccordionPrimitive.Header className="flex items-center">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/accordion-trigger flex flex-1 items-center justify-between gap-4 px-4 py-3 text-left text-sm font-medium transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring",
          className
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[panel-open]/accordion-trigger:rotate-180" />
      </AccordionPrimitive.Trigger>
      {actions && <div className="pr-3">{actions}</div>}
    </AccordionPrimitive.Header>
  )
}

function AccordionPanel({
  className,
  children,
  ...props
}: AccordionPrimitive.Panel.Props) {
  const variant = React.useContext(VariantContext)
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-panel"
      className={cn(
        "h-[var(--accordion-panel-height)] overflow-hidden transition-[height,opacity] duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0",
        variant === "card" && "text-sm",
        className
      )}
      {...props}
    >
      <div className={variant === "web" ? "pb-6" : "px-4 pb-4"}>{children}</div>
    </AccordionPrimitive.Panel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionPanel }
