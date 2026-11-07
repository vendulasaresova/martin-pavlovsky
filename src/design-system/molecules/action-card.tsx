import type * as React from "react"

import { IconChip } from "@/design-system/atoms/icon-chip"
import { Card, CardContent } from "@/design-system/molecules/card"
import { cn } from "@/lib/utils"

type ActionCardProps = {
  /** The icon element, e.g. `<ShoppingBag strokeWidth={1.5} />`. */
  icon?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  /** The next step: usually one `xl` Button or LinkButton. Right on a computer, below on a phone. */
  action?: React.ReactNode
  /** `inverse`: the dark card, for the one thing that blocks everything else (intake). */
  variant?: "default" | "inverse"
  className?: string
  /** Extra content under the row, e.g. the QR code after booking. */
  children?: React.ReactNode
}

/**
 * A prompt to do something: an icon, what and why in one sentence, and the button. Offers
 * („Chceš přidat další službu?“), a freed slot, the intake. An empty list uses `EmptyState`.
 */
function ActionCard({ icon, title, description, action, variant = "default", className, children }: ActionCardProps) {
  const inverse = variant === "inverse"
  return (
    <Card data-slot="action-card" variant={variant} className={className}>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {icon && (
              <IconChip size="lg" tone={inverse ? "inverse" : "neutral"}>
                {icon}
              </IconChip>
            )}
            <div className="flex flex-col gap-1">
              <h3 className="text-h3">{title}</h3>
              {description && (
                <p className={cn("text-sm", inverse ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {description}
                </p>
              )}
            </div>
          </div>
          {action && <div className="flex w-full shrink-0 gap-2 sm:w-auto [&>*]:w-full sm:[&>*]:w-auto">{action}</div>}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

export { ActionCard }
export type { ActionCardProps }
