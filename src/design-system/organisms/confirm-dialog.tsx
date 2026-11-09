"use client"

import { useState, useTransition, type ReactElement, type ReactNode } from "react"
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"

import { Button } from "@/design-system/atoms/button"

/**
 * "Are you sure?" before something hard to undo — the app's replacement for window.confirm().
 * An alert dialog: announced as one, and it doesn't close on an outside click, only by a choice
 * (or Escape). `trigger` is the render target, props only (`<IconButton aria-label="Smazat" />`);
 * this component's children become the trigger's content:
 *
 *   <ConfirmDialog trigger={<IconButton aria-label="Smazat" />} title="Smazat měření?" onConfirm={…}>
 *     <Trash2 />
 *   </ConfirmDialog>
 */
export function ConfirmDialog({
  trigger,
  children,
  title,
  description,
  confirmLabel = "Potvrdit",
  cancelLabel = "Zrušit",
  destructive = true,
  onConfirm,
}: {
  trigger: ReactElement
  children: ReactNode
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => Promise<void> | void
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialogPrimitive.Trigger render={trigger}>{children}</AlertDialogPrimitive.Trigger>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <AlertDialogPrimitive.Popup className="fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-box bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <AlertDialogPrimitive.Title className="text-h3">{title}</AlertDialogPrimitive.Title>
          {description && (
            <AlertDialogPrimitive.Description className="text-sm text-muted-foreground">
              {description}
            </AlertDialogPrimitive.Description>
          )}
          <div className="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-box border-t bg-muted/50 p-4 sm:flex-row sm:justify-end">
            <AlertDialogPrimitive.Close
              disabled={pending}
              render={<Button type="button" variant="outline" size="sm" />}
            >
              {cancelLabel}
            </AlertDialogPrimitive.Close>
            <Button
              type="button"
              variant={destructive ? "destructive" : "default"}
              size="sm"
              loading={pending}
              loadingText="Chvilku…"
              onClick={() => {
                startTransition(async () => {
                  await onConfirm()
                  setOpen(false)
                })
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </AlertDialogPrimitive.Popup>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  )
}
