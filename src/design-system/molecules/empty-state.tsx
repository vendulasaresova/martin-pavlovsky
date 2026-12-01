import { Hourglass } from "lucide-react"
import type * as React from "react"

import { IconChip } from "@/design-system/atoms/icon-chip"
import { Card, CardContent } from "@/design-system/molecules/card"
import { ActionCard } from "@/design-system/molecules/action-card"
import { cn } from "@/lib/utils"

type EmptyStateProps = {
  /**
   * `card`: a card of its own in place of the missing list. `inline`: one quiet sentence.
   * `placeholder`: centered inside a widget that's already a card (an empty chart), no card of
   * its own. `pending`: something being prepared for the client („Plán připravuju“), on the
   * slate `emphasis` card with an hourglass, the one look for every „připravuje se“.
   */
  variant?: "card" | "inline" | "placeholder" | "pending"
  /** Card and placeholder: an icon (in an IconChip) marking what's missing. */
  icon?: React.ReactNode
  /** Card and placeholder: a short heading, e.g. „Žádný další termín“. */
  title?: React.ReactNode
  /** Card and placeholder: the next step, usually a LinkButton. */
  action?: React.ReactNode
  className?: string
  /** What's missing and, if useful, why or what happens next. */
  children: React.ReactNode
}

/**
 * „Zatím tu nic není.“ Shown in place of an empty list or a locked section. `inline` is a quiet
 * sentence (dense admin lists, secondary lists); `card` stands on its own, optionally with an
 * icon, a heading and the next step; `placeholder` fills an empty widget (a chart with no data
 * yet) with the same icon, heading and sentence, centered.
 */
function EmptyState({ variant = "inline", icon, title, action, className, children }: EmptyStateProps) {
  if (variant === "inline") {
    return (
      <p data-slot="empty-state" className={cn("text-sm text-muted-foreground", className)}>
        {children}
      </p>
    )
  }

  if (variant === "pending") {
    return (
      <ActionCard
        variant="emphasis"
        icon={icon ?? <Hourglass strokeWidth={1.5} />}
        title={title}
        description={children}
        action={action}
        className={className}
      />
    )
  }

  if (variant === "placeholder") {
    return (
      <div
        data-slot="empty-state"
        className={cn("flex flex-col items-center justify-center gap-3 px-4 py-6 text-center", className)}
      >
        {icon && <IconChip size="lg">{icon}</IconChip>}
        <div className="flex max-w-xs flex-col gap-1">
          {title && <h3 className="text-h3">{title}</h3>}
          <p className="text-sm text-pretty text-muted-foreground">{children}</p>
        </div>
        {action}
      </div>
    )
  }

  if (icon || title || action) {
    // Same frame as any other prompt: the empty state's next step is a call to action.
    return (
      <ActionCard icon={icon} title={title} description={children} action={action} className={className} />
    )
  }
  return (
    <Card data-slot="empty-state" className={className}>
      <CardContent className="text-sm text-muted-foreground">{children}</CardContent>
    </Card>
  )
}

export { EmptyState }
export type { EmptyStateProps }
