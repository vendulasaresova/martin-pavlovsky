import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { Spinner } from "@/design-system/atoms/spinner"
import { cn } from "@/lib/utils"

// A bigger touch target on a phone without changing how the button looks.
const ICON_HIT = "relative max-sm:after:absolute max-sm:after:-inset-1.5 max-sm:after:content-['']"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        // A step the client still has to take (the intake): the main button that every few
        // seconds beats twice, like a heartbeat (five times, then still). At most one per screen; still when reduced motion is asked for.
        attention:
          "bg-primary text-primary-foreground hover:bg-primary/80 motion-safe:animate-attention focus-visible:animate-none",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        link: "text-primary underline-offset-4 hover:underline",
        // For the dark bands (bg-inverse): CTA banner, footer, booking contact strip
        inverse: "bg-inverse-foreground text-inverse hover:bg-inverse-foreground/90",
        "inverse-ghost":
          "text-inverse-foreground hover:bg-inverse-foreground/10 hover:text-inverse-foreground",
      },
      size: {
        // default and sm follow the zone's density (R6, tokens/layout.css).
        // In a page's actions (data-slot="page-actions", PageHeader) text
        // buttons go full width on a phone; icon buttons don't.
        default:
          "h-(--control-h) gap-1.5 px-2.5 max-sm:in-data-[slot=page-actions]:w-full has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        sm: "h-(--control-h-sm) gap-1 px-2.5 max-sm:in-data-[slot=page-actions]:w-full text-[0.8rem] in-data-[slot=button-group]:rounded-control has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        // The big call to action: 40 px with wide padding in every zone, 48 px on a phone.
        xl: "h-10 gap-2 px-6 max-sm:h-12 max-sm:in-data-[slot=page-actions]:w-full",
        // Icon buttons keep their look; on a phone an invisible ring around
        // them makes the touch target about 44 px (ICON_HIT above).
        icon: `size-8 ${ICON_HIT}`,
        "icon-xs": `size-6 in-data-[slot=button-group]:rounded-control [&_svg:not([class*='size-'])]:size-3 ${ICON_HIT} max-sm:after:-inset-2.5`,
        "icon-sm": `size-7 in-data-[slot=button-group]:rounded-control ${ICON_HIT} max-sm:after:-inset-2`,
        "icon-lg": `size-9 ${ICON_HIT}`,
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/**
 * The one button. `variant`: `default` (main action), `attention` (a step
 * still to do, pulses; one per screen), `outline`, `secondary`, `ghost`,
 * `destructive`, `link`, and `inverse` / `inverse-ghost` on dark bands. `size`: `sm` and `default`
 * for dense admin, `xl` for the site and client zone. `loading` disables it and
 * shows a spinner, with `loadingText` („Ukládám…“) in place of the label if given. For a link use
 * `LinkButton`, for an icon alone `IconButton`, for a form submit `SubmitButton`.
 */
function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  loadingText,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Busy: disabled, `aria-busy`, spinner before the label. */
    loading?: boolean
    /** Label while busy, e.g. „Rezervuji…“. Keeps the normal label when omitted. */
    loadingText?: React.ReactNode
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-size={size ?? "default"}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Spinner aria-hidden />
          {/* toArray keys the label's parts, now siblings of the spinner */}
          {React.Children.toArray(loadingText ?? children)}
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
