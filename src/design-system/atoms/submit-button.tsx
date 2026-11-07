"use client"

import type { ComponentProps } from "react"
import { useFormStatus } from "react-dom"

import { Button } from "@/design-system/atoms/button"

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type" | "loading">

/**
 * Submits the surrounding `<form>` and shows the busy state while its action runs
 * (`useFormStatus`). Must render inside the form. Label defaults to „Uložit“, busy label to
 * „Ukládám…“.
 */
function SubmitButton({ children = "Uložit", loadingText = "Ukládám…", ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" loading={pending} loadingText={loadingText} {...props}>
      {children}
    </Button>
  )
}

export { SubmitButton }
export type { SubmitButtonProps }
