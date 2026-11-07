import Image from "next/image"

import { cn } from "@/lib/utils"

const SIZE = {
  sm: { className: "size-10 text-xs", px: 40 },
  md: { className: "size-12 text-sm", px: 48 },
  xl: { className: "size-20 text-2xl", px: 80 },
} as const

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  const letters = parts.length > 1 ? `${parts[0][0]}${parts.at(-1)![0]}` : parts[0].slice(0, 2)
  return letters.toUpperCase()
}

/**
 * A person as a circle: their photo, or initials (first and last name) on the primary fill.
 * `size`: `sm` 40 px, `md` 48 px, `xl` 80 px.
 */
function Avatar({
  name,
  src,
  size = "sm",
  className,
}: {
  name: string
  src?: string | null
  size?: keyof typeof SIZE
  className?: string
}) {
  return (
    <div
      data-slot="avatar"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground",
        SIZE[size].className,
        className
      )}
    >
      {src ? (
        <Image src={src} alt={name} fill sizes={`${SIZE[size].px}px`} className="object-cover" />
      ) : (
        initials(name)
      )}
    </div>
  )
}

export { Avatar }
