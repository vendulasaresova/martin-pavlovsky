import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Small round or square holder behind an icon, used to tell object types apart at a glance in
// lists, rows and cards. Replaces hand-written `flex size-9 items-center justify-center
// rounded-full bg-chip …` copies.
const iconTileVariants = cva("inline-grid shrink-0 place-items-center [&>svg]:size-4", {
  variants: {
    tone: {
      neutral: "bg-chip text-chip-foreground",
      success: "bg-success-muted text-success",
      warning: "bg-warning-muted text-warning",
      danger: "bg-destructive-muted text-destructive",
    },
    size: {
      sm: "size-8",
      md: "size-9",
      lg: "size-10",
    },
    shape: {
      round: "rounded-full",
      square: "rounded-item",
    },
  },
  defaultVariants: { tone: "neutral", size: "md", shape: "round" },
});

interface IconTileProps
  extends
    Omit<React.HTMLAttributes<HTMLSpanElement>, "children">,
    VariantProps<typeof iconTileVariants> {
  icon: LucideIcon;
}

/**
 * Icon in a tinted tile. `tone`: `neutral`, `success`, `warning`, `danger`; `size`: `sm`/`md`/`lg`;
 * `shape`: `round` or `square`. Decorative (`aria-hidden`) — the name sits next to it.
 */
const IconTile = React.forwardRef<HTMLSpanElement, IconTileProps>(function IconTile(
  { icon: Icon, tone, size, shape, className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn(iconTileVariants({ tone, size, shape }), className)}
      aria-hidden
      {...props}
    >
      <Icon />
    </span>
  );
});
IconTile.displayName = "IconTile";

export { IconTile, iconTileVariants };
export type { IconTileProps };
