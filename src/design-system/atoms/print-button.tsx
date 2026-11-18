"use client"

import type * as React from "react"
import { Printer } from "lucide-react"

import { Button } from "@/design-system/atoms/button"

/**
 * Opens the browser's print dialog (print or save as PDF). For pages made to be printed: the
 * výživový plán, dárkové poukazy. Outline by default; `variant` and `size` pass through.
 */
function PrintButton({
  children = "Vytisknout",
  variant = "outline",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick" | "type">) {
  return (
    <Button type="button" variant={variant} onClick={() => window.print()} {...props}>
      <Printer />
      {children}
    </Button>
  )
}

export { PrintButton }
