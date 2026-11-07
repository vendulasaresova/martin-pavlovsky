import type * as React from "react"

import { Card, CardContent } from "@/design-system/molecules/card"
import { IconChip } from "@/design-system/atoms/icon-chip"
import { cn } from "@/lib/utils"

type EmptyStateProps = {
  /** `card`: a card of its own in place of the missing list. `inline`: one quiet sentence. */
  variant?: "card" | "inline"
  /** Card only: an icon (in an IconChip) marking what's missing. */
  icon?: React.ReactNode
  /** Card only: a short heading, e.g. „Žádný další termín“. */
  title?: React.ReactNode
  /** Card only: the next step, usually a LinkButton. */
  action?: React.ReactNode
  className?: string
  /** What's missing and, if useful, why or what happens next. */
  children: React.ReactNode
}

/**
 * „Zatím tu nic není.“ Shown in place of an empty list or a locked section. `inline` is a quiet
 * sentence (dense admin lists, secondary lists); `card` stands on its own, optionally with an
 * icon, a heading and the next step.
 */
function EmptyState({ variant = "inline", icon, title, action, className, children }: EmptyStateProps) {
  if (variant === "inline") {
    return (
      <p data-slot="empty-state" className={cn("text-sm text-muted-foreground", className)}>
        {children}
      </p>
    )
  }

  const rich = Boolean(icon || title || action)
  return (
    <Card data-slot="empty-state" className={cn(className)}>
      <CardContent className={cn(rich ? "flex flex-col gap-4" : "text-sm text-muted-foreground")}>
        {rich ? (
          <>
            <div className="flex items-center gap-3">
              {icon && <IconChip size="lg">{icon}</IconChip>}
              <div className="flex flex-col gap-1">
                {title && <h3 className="font-medium text-foreground">{title}</h3>}
                <div className="text-sm text-muted-foreground">{children}</div>
              </div>
            </div>
            {action && <div className="flex flex-wrap gap-2">{action}</div>}
          </>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  )
}

export { EmptyState }
export type { EmptyStateProps }
