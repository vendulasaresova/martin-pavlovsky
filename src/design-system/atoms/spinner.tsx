import { Loader2 } from "lucide-react"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** Spinning loader. Stands alone as a status; inside a busy control pass `aria-hidden`. */
function Spinner({ className, ...props }: ComponentProps<"svg">) {
  return (
    <Loader2
      role="status"
      aria-label="Načítání"
      data-slot="spinner"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
