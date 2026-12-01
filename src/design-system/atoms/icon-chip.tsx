import type { ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const iconChipVariants = cva(
  "flex shrink-0 items-center justify-center rounded-full [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      size: {
        // Inline in a line of text, e.g. a recipe's ingredient list
        xs: "size-6 [&>svg:not([class*='size-'])]:size-3",
        sm: "size-8",
        md: "size-9",
        lg: "size-10",
        xl: "size-11 [&>svg:not([class*='size-'])]:size-5",
      },
      tone: {
        neutral: "bg-chip text-chip-foreground",
        // Black with white: numbered steps (a recipe's Postup)
        strong: "bg-primary text-primary-foreground",
        success: "bg-success-muted text-success",
        warning: "bg-warning-muted text-warning",
        danger: "bg-destructive-muted text-destructive",
        // On the grey Card variant="emphasis": the page background lifts the icon off it
        emphasis: "bg-background text-foreground",
        // On the dark Card variant="inverse"
        inverse: "bg-primary-foreground/10 text-primary-foreground",
      },
    },
    defaultVariants: { size: "md", tone: "neutral" },
  }
)

type IconChipProps = ComponentProps<"span"> & VariantProps<typeof iconChipVariants>

/**
 * An icon in a round tinted holder, marking what kind of thing a row or card is. Pass the icon
 * as the child. `size`: `xs` 24 px (inline in a line of text), `sm` 32 px, `md` 36 px, `lg` 40 px, `xl` 44 px. Decorative: the
 * row's own text names the thing.
 */
function IconChip({ size, tone, className, ...props }: IconChipProps) {
  return (
    <span
      data-slot="icon-chip"
      aria-hidden
      className={cn(iconChipVariants({ size, tone }), className)}
      {...props}
    />
  )
}

export { IconChip, iconChipVariants }
export type { IconChipProps }
