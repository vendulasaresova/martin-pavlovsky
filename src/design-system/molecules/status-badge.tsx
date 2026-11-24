import type * as React from "react"
import { CalendarX, CircleCheck, CircleDashed, CircleSlash, CircleX, Clock, Gift, PencilLine, Undo2 } from "lucide-react"

import { Badge } from "@/design-system/atoms/badge"

// One status, one look, in every zone. Meaning decides the color: done = success, waiting for
// someone to act = warning, failed = destructive, no longer relevant = muted.
const STATUS = {
  paid: { variant: "success", icon: CircleCheck, label: "Zaplaceno" },
  confirmed: { variant: "success", icon: CircleCheck, label: "Potvrzeno" },
  pending: { variant: "warning", icon: Clock, label: "Čeká na platbu" },
  refundPending: { variant: "warning", icon: Clock, label: "Čeká na vrácení" },
  failed: { variant: "destructive", icon: CircleX, label: "Selhalo" },
  cancelled: { variant: "muted", icon: CircleSlash, label: "Zrušeno" },
  refunded: { variant: "muted", icon: Undo2, label: "Vráceno" },
  // Dárkové poukazy: printed but not sold yet, ready to use, used, past its date
  unsold: { variant: "outline", icon: CircleDashed, label: "Neprodáno" },
  active: { variant: "success", icon: CircleCheck, label: "Aktivní" },
  redeemed: { variant: "muted", icon: Gift, label: "Uplatněno" },
  expired: { variant: "muted", icon: CalendarX, label: "Propadlo" },
  // Plán výživy, který klient ještě nevidí
  draft: { variant: "outline", icon: PencilLine, label: "Koncept" },
} as const

type Status = keyof typeof STATUS

type StatusBadgeProps = {
  status: Status
  /** Overrides the default label where Czech grammar needs it („Zrušena“ for a platba). */
  children?: React.ReactNode
  className?: string
}

/**
 * A status as color + icon + text: `paid`, `confirmed`, `pending`, `refundPending`, `failed`,
 * `cancelled`, `refunded`, for gift vouchers `unsold`, `active`, `redeemed`, `expired`, and `draft` for a plan the client can't see yet. Use it for every booking, order and payment status so the same
 * state looks the same in the client zone and in admin.
 */
function StatusBadge({ status, children, className }: StatusBadgeProps) {
  const { variant, icon: Icon, label } = STATUS[status]
  return (
    <Badge variant={variant} className={className}>
      <Icon aria-hidden />
      {children ?? label}
    </Badge>
  )
}

export { StatusBadge }
export type { Status, StatusBadgeProps }
