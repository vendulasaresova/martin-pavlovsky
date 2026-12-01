"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"

import { IconButton } from "@/design-system/atoms/icon-button"
import { useMediaQuery } from "@/hooks/use-media-query"
import { cn } from "@/lib/utils"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

const SIDE_CLASS = {
  right:
    "inset-y-0 right-0 h-full w-full max-w-xl border-l data-open:slide-in-from-right data-closed:slide-out-to-right",
  left: "inset-y-0 left-0 h-full w-3/4 max-w-xl border-r data-open:slide-in-from-left data-closed:slide-out-to-left",
  bottom:
    "inset-x-0 bottom-0 max-h-[85svh] rounded-t-card border-t data-open:slide-in-from-bottom data-closed:slide-out-to-bottom",
  top: "inset-x-0 top-0 max-h-[85svh] border-b data-open:slide-in-from-top data-closed:slide-out-to-top",
}

/**
 * A panel over the page: from the right on a computer, from the bottom on a phone
 * (`side="responsive"`, the default). Inside: `SheetHeader` (title), `SheetBody` (scrolls) and
 * `SheetFooter` (actions, always at the bottom edge). For a form, wrap body and footer in
 * `SheetForm` so the footer's submit button submits it. `keepMounted` keeps unsaved state
 * alive while closed (the intake wizard).
 */
function SheetContent({
  className,
  children,
  side = "responsive",
  showCloseButton = true,
  keepMounted,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "responsive" | "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  keepMounted?: boolean
}) {
  // false on the server and first paint; harmless, a sheet only opens after an interaction.
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const resolved = side === "responsive" ? (isDesktop ? "right" : "bottom") : side

  return (
    <SheetPrimitive.Portal data-slot="sheet-portal" keepMounted={keepMounted}>
      <SheetPrimitive.Backdrop
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs"
      />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={resolved}
        className={cn(
          // Base UI's Dialog.Popup sets data-open/data-closed, so this animates like dialog.tsx,
          // with a directional slide instead of a zoom.
          "fixed z-50 flex flex-col bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:duration-300 data-open:ease-out data-open:fade-in-0 data-closed:animate-out data-closed:duration-200 data-closed:ease-in data-closed:fade-out-0",
          SIDE_CLASS[resolved],
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={<IconButton aria-label="Zavřít" size="sm" className="absolute top-3 right-3" />}
          >
            <XIcon />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

/** Title (and optional Eyebrow / description) at the top, divided from the body. */
function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6", className)}
      {...props}
    />
  )
}

/** The content; scrolls when it's taller than the panel. */
function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-body"
      className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-6", className)}
      {...props}
    />
  )
}

/**
 * The actions, always at the bottom edge of the panel. Main action last (rightmost). Side by side;
 * a lone button goes full width on a phone (a button is full width only when nothing shares its row).
 */
function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "flex shrink-0 flex-wrap justify-end gap-2 border-t px-6 py-4 max-sm:[&>*:only-child]:w-full",
        className
      )}
      {...props}
    />
  )
}

/** A form spanning `SheetBody` + `SheetFooter`, so the footer's submit button belongs to it. */
function SheetForm({ className, ...props }: React.ComponentProps<"form">) {
  return (
    <form data-slot="sheet-form" className={cn("flex min-h-0 flex-1 flex-col", className)} {...props} />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-h2 text-foreground", className)}
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
}
