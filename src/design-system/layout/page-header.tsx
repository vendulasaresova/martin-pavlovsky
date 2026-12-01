import type * as React from "react"

import { BackLink } from "@/design-system/atoms/back-link"
import { Eyebrow } from "@/design-system/atoms/eyebrow"
import { cn } from "@/lib/utils"

type PageHeaderProps = {
  title: React.ReactNode
  /** „← Zpět na …“ above the title: where it goes and what that place is called. */
  back?: { href: string; label: React.ReactNode }
  /** Small label above the title (Eyebrow), e.g. the section name. */
  eyebrow?: React.ReactNode
  /** One sentence under the title. */
  description?: React.ReactNode
  /** Next to the title, e.g. a Badge with a status. */
  meta?: React.ReactNode
  /** Buttons on the right; wrap under the title on a phone. */
  actions?: React.ReactNode
  className?: string
}

/**
 * The top of a page: optional back link, an eyebrow, the page title (`text-h1`), an optional status beside
 * it, a description under it and actions on the right. One per page, the only `<h1>`. On paper the
 * back link and the actions are left out.
 */
function PageHeader({ title, back, eyebrow, description, meta, actions, className }: PageHeaderProps) {
  return (
    <header data-slot="page-header" className={cn("flex flex-col gap-4", className)}>
      {back && <BackLink href={back.href} className="print:hidden">{back.label}</BackLink>}
      <div className="flex flex-col gap-1">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {/* Actions share the title's row, so they line up with the title, not the whole block */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="text-h1 text-foreground">{title}</h1>
            {meta}
          </div>
          {/* On a phone the action buttons (not icon buttons or text links) go full width. */}
          {actions && (
            <div data-slot="page-actions" className="flex flex-wrap items-center gap-2 print:hidden max-sm:w-full">
              {actions}
            </div>
          )}
        </div>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
    </header>
  )
}

export { PageHeader }
export type { PageHeaderProps }
