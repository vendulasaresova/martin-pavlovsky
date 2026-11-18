import type * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react"

import { IconButton } from "@/design-system/atoms/icon-button"
import { cn } from "@/lib/utils"

const alertVariants = cva(
  "flex items-start gap-2 rounded-control px-3 py-2 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        destructive: "bg-destructive-muted text-destructive",
        warning: "bg-warning-muted text-warning",
        success: "bg-success-muted text-success",
        info: "bg-muted text-foreground",
      },
    },
    defaultVariants: { variant: "destructive" },
  }
)

const ICON = { destructive: CircleAlert, warning: TriangleAlert, success: CircleCheck, info: Info }

type AlertProps = Omit<React.ComponentProps<"div">, "role" | "title"> &
  VariantProps<typeof alertVariants> & {
    /** Shows a close button; the caller hides the alert. */
    onDismiss?: () => void
    /** Short bold heading above the message, e.g. „Dobré vědět“ for a friendly note. */
    title?: React.ReactNode
  }

/**
 * A message inside the page: an error after a submit, a confirmation, a warning. `variant`:
 * `destructive` (default), `warning`, `success`, `info`. Always icon + text, never color alone.
 * Errors and warnings are announced right away (`role="alert"`), the rest politely
 * (`role="status"`). For a short message that floats over the page, use a toast.
 */
function Alert({ variant, onDismiss, title, className, children, ...props }: AlertProps) {
  const Icon = ICON[variant ?? "destructive"]
  const urgent = !variant || variant === "destructive" || variant === "warning"
  return (
    <div
      data-slot="alert"
      role={urgent ? "alert" : "status"}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children}
      </div>
      {onDismiss && (
        <IconButton
          aria-label="Zavřít"
          size="xs"
          onClick={onDismiss}
          className="-my-0.5 -mr-1 text-current opacity-70 hover:bg-transparent hover:text-current hover:opacity-100"
        >
          <X />
        </IconButton>
      )}
    </div>
  )
}

export { Alert, alertVariants }
export type { AlertProps }
