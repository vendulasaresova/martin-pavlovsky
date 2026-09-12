"use client"

import { useState, useTransition, type ReactElement, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

// In-app replacement for window.confirm() — same "render a trigger, ask
// before running something hard to undo" job, but styled like the rest of
// the app instead of the browser's own chrome, and closeable by clicking
// outside/Escape like every other dialog here.
//
// `trigger` is the render target (props only, no children — same
// DialogTrigger render={<Button .../>} convention used everywhere else in
// this codebase); this component's own children become its content, e.g.
// <ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" />} ...>
//   <Trash2 />
// </ConfirmDialog>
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
    <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            size="sm"
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                await onConfirm()
                setOpen(false)
              })
            }}
          >
            {pending ? "Chvilku…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
