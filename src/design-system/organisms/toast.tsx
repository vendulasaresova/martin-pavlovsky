"use client"

import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { CheckCircle2, XCircle, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

// A single global manager (not the useToastManager() hook) so any client
// component — a delete confirmation, a save action's completion handler —
// can queue a toast with `toast.success(...)` without being inside
// <Toast.Provider>'s subtree. <Toaster/> below is the one place that
// actually renders whatever's queued on it.
const manager = ToastPrimitive.createToastManager()

const TOAST_ICON: Record<string, React.ReactNode> = {
  success: (
    <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-foreground" strokeWidth={1.75} />
  ),
  error: (
    <XCircle className="mt-0.5 size-4.5 shrink-0 text-destructive" strokeWidth={1.75} />
  ),
}

export const toast = {
  success: (description: string, title?: string) =>
    manager.add({ type: "success", title, description, timeout: 4000 }),
  error: (description: string, title?: string) =>
    manager.add({ type: "error", title, description, timeout: 6000 }),
}

// Stacked bottom-right toasts — layout/animation classes are the ones from
// Base UI's own Tailwind demo (they read the --toast-* custom properties
// Toast.Root sets, so they're load-bearing, not decorative); only the
// color/shape utilities were swapped for this app's own tokens.
function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((item) => (
    <ToastPrimitive.Root
      key={item.id}
      toast={item}
      className={cn(
        "[--gap:0.5rem] [--peek:0.5rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))]",
        "absolute right-0 bottom-0 left-auto z-[calc(1000-var(--toast-index))] mr-0 w-full origin-bottom",
        "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))]",
        "rounded-box bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 select-none",
        "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-ending-style:opacity-0 data-limited:opacity-0",
        "data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
        "data-starting-style:[transform:translateY(150%)]",
        "[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]",
        "data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
        "data-expanded:data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
        "data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
        "data-expanded:data-ending-style:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        "data-expanded:data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
        "data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        "data-expanded:data-ending-style:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
        "h-[var(--height)] data-expanded:h-[var(--toast-height)]",
        "[transition:transform_0.5s_cubic-bezier(0.22,1,0.36,1),opacity_0.5s,height_0.15s]"
      )}
    >
      <ToastPrimitive.Content className="flex items-start gap-3 overflow-hidden p-3.5 transition-opacity duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-behind:opacity-0 data-expanded:opacity-100">
        {item.type && TOAST_ICON[item.type]}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-px">
          {item.title && (
            <ToastPrimitive.Title className="text-sm font-medium" />
          )}
          {item.description && (
            <ToastPrimitive.Description className="text-sm text-muted-foreground" />
          )}
        </div>
        <ToastPrimitive.Close
          aria-label="Zavřít"
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <XIcon className="size-4" />
        </ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ))
}

export function Toaster() {
  return (
    <ToastPrimitive.Provider toastManager={manager}>
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport className="fixed right-4 bottom-4 z-50 mx-auto flex w-[calc(100vw-2rem)] flex-col gap-2 sm:right-6 sm:bottom-6 sm:w-96">
          <ToastList />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  )
}
