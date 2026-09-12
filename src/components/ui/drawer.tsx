"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useMediaQuery } from "@/hooks/use-media-query"

// A drop-in replacement for `@/components/ui/dialog`, exporting the exact
// same `Dialog.*` names so a screen can switch a centered modal to a
// slide-in drawer with a one-line import-path change and nothing else.
//
// The drawer form factor matches the client zone (KZ) sheets: it slides in
// from the right on md+, up from the bottom below md. The header/footer
// chrome is kept pixel-identical to dialog.tsx so every existing
// `<DialogHeader>/<form>/<DialogFooter>` body renders unchanged — only the
// container's position and entrance animation differ.

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({ className, ...props }: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  // `false` on the server / first paint — harmless here, the drawer only
  // ever mounts behind a user interaction (see use-media-query.ts).
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const side = isDesktop ? "right" : "bottom"

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        data-side={side}
        className={cn(
          // Shared: slide-in panel, padded like dialog.tsx's DialogContent so
          // existing form bodies keep their spacing. Scrolls as a whole when
          // the form is taller than the panel. Deliberately NOT pinning a
          // trailing <DialogFooter>/submit button to the bottom edge (that
          // used to happen via `mt-auto` on the form's last child) — the
          // save action belongs right after whatever it's saving, not
          // separated by empty space at the bottom of a tall panel.
          "fixed z-50 flex flex-col gap-4 overflow-y-auto bg-popover bg-clip-padding p-4 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none",
          "data-open:animate-in data-open:duration-300 data-open:ease-out data-closed:animate-out data-closed:duration-200 data-closed:ease-in data-open:fade-in-0 data-closed:fade-out-0",
          // Every admin drawer shares this one width (~third of a typical
          // desktop screen) — see sheet.tsx for the client zone's matching
          // default. A caller only overrides it for content that's
          // structurally wider than a form (e.g. MealFoodsDrawer's
          // multi-column food-scoring table), not as a per-dialog style
          // choice — that's what made drawers inconsistent before.
          side === "right"
            ? "inset-y-0 right-0 h-full w-full max-w-xl border-l data-open:slide-in-from-right data-closed:slide-out-to-right"
            : "inset-x-0 bottom-0 mx-auto max-h-[85svh] rounded-t-2xl border-t data-open:slide-in-from-bottom data-closed:slide-out-to-bottom",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button variant="ghost" className="absolute top-3 right-3" size="icon-sm" />
            }
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-heading text-base leading-none font-medium", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
