import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// The small uppercase, letter-spaced label used above section headings,
// sheet titles, and page headers throughout the app (marketing sections,
// admin/login/client headers, sheet drawers) — one place for the type
// treatment so it can't drift between call sites. Callers needing a
// different color for a dark surface (e.g. text-primary-foreground/60)
// pass it via className, which wins over the default.
export function Eyebrow({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase",
        className
      )}
      {...props}
    />
  );
}
