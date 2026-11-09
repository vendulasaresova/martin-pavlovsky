import type { ComponentProps } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"

type BackLinkProps = ComponentProps<typeof Link>

/** „← Zpět na …“ above a page title, pointing one level up. The child is the target's name. */
function BackLink({ className, children, ...props }: BackLinkProps) {
  return (
    <Link
      data-slot="back-link"
      className={cn(
        "flex w-fit items-center gap-1.5 rounded-item text-sm text-muted-foreground hover:text-foreground",
        className
      )}
      {...props}
    >
      <ArrowLeft className="size-4" aria-hidden />
      {children}
    </Link>
  )
}

export { BackLink }
export type { BackLinkProps }
