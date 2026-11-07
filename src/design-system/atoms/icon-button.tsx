import type { ComponentProps } from "react"

import { Button } from "@/design-system/atoms/button"

const SIZE = { xs: "icon-xs", sm: "icon-sm", md: "icon", lg: "icon-lg" } as const

type IconButtonProps = Omit<ComponentProps<typeof Button>, "size"> & {
  /** Required: the button has no visible text, so this is its name for screen readers (Czech). */
  "aria-label": string
  size?: keyof typeof SIZE
}

/**
 * A round button with only an icon as its content. `size`: `xs` 24 px, `sm` 28 px, `md` 32 px,
 * `lg` 36 px. Defaults to `ghost`. Works as a render target too:
 * `<DialogTrigger render={<IconButton aria-label="Smazat" />}><Trash2 /></DialogTrigger>`.
 */
function IconButton({ size = "md", variant = "ghost", ...props }: IconButtonProps) {
  return <Button size={SIZE[size]} variant={variant} {...props} />
}

export { IconButton }
export type { IconButtonProps }
