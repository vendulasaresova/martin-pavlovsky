
import { confirmBookingPayment, resolveBookingRefund } from "@/app/admin/clients/actions";
import { BookingHoldCountdown } from "@/components/admin/booking-hold-countdown";
import { Badge } from "@/design-system/atoms/badge";
import { Button } from "@/design-system/atoms/button";
import type { BookingOrder } from "@/lib/db/queries/payments";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { ListItem } from "@/design-system/molecules/list-item";

// No "use client" here on purpose — this renders fine from either a Server
// Component (the Čeká na potvrzení / Storno lists on the Platby page, mapped
// directly) or a Client Component (BookingOrdersHistory below, which needs
// one to hand ShowMoreList a renderItem closure — a Server Component can't
// pass a function prop across that boundary, see its own comment). The
// <form action={serverAction.bind(...)}> pattern works unchanged in both.
function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

// A booking made through createClientBooking (client/actions.ts) moves
// through this page's Objednávky section only as long as it still needs
// something: waiting on its payment to land ("pending"), cancelled with
// money still owed back ("storno"), or cancelled and resolved one way or
// another ("history" — refunded, or nothing to refund). Once it's simply
// confirmed and not cancelled, confirmBookingPayment has already written
// its payment into the one shared ledger (payments table), so it shows up
// in Platby za služby below like anything else and has nothing left to
// show here — "settled" is deliberately excluded from every list the
// Platby page renders, instead of repeating the same paid amount a second
// time with no new information (just the session's date, which belongs on
// the client's own Termíny tab, not this page).
export function bookingOrderBucket(
  order: BookingOrder
): "pending" | "storno" | "history" | "settled" {
  if (order.status !== "cancelled" && !order.paidAt) return "pending";
  if (order.status === "cancelled" && order.refundCents != null && !order.refundResolvedAt) {
    return "storno";
  }
  if (order.status === "cancelled") return "history";
  return "settled";
}

// One tile per booking order — what service, what's already been paid
// online, and the one action its bucket actually needs: confirm the
// payment landed (which also confirms the slot to the client), or, for a
// cancelled one still owing money back, confirm the refund went out.
// `faded` matches the grey-out the rest of the app uses for settled/past
// items (event-row.tsx, MeetingRow) — only the Proběhlé section passes it.
export function BookingOrderCard({ order, faded = false }: { order: BookingOrder; faded?: boolean }) {
  const bucket = bookingOrderBucket(order);
  const amountLabel =
    order.cashRemainderCents != null
      ? `Záloha ${formatPrice(order.depositAmountCents, order.currency)} · doplatek ${formatPrice(order.cashRemainderCents, order.currency)} hotově`
      : `Celá částka ${formatPrice(order.depositAmountCents, order.currency)}`;

  return (
    <ListItem
      muted={faded}
      href={order.clientId ? `/admin/clients/${order.clientId}` : undefined}
      title={order.clientName}
      meta={<Badge variant="outline">{order.serviceName}</Badge>}
      description={
        <>
          {formatCzechDayMonth(new Date(order.startsAt))}, {formatCzechTime(new Date(order.startsAt))}
          {/* Settled history shows the amount on the right, like Platby za
              služby; pending/storno keep it here, where the right side is
              busy with the thing that needs doing. */}
          {bucket !== "history" && ` · ${amountLabel}`}
          {bucket === "pending" && (
            <span className="block">
              <BookingHoldCountdown createdAt={order.createdAt} />
            </span>
          )}
        </>
      }
      trailing={
        <>
          {bucket === "history" && (
            <span className="text-sm font-medium tabular-nums">{amountLabel}</span>
          )}
        {bucket === "storno" ? (
          <>
            <StatusBadge status="refundPending" />
            {order.clientId && (
              <form action={resolveBookingRefund.bind(null, order.clientId, order.id)}>
                <Button type="submit" size="sm" variant="outline">
                  Potvrdit vrácení {formatPrice(order.refundCents!, order.currency)}
                </Button>
              </form>
            )}
          </>
        ) : bucket === "pending" ? (
          <>
            <StatusBadge status="pending" />
            {order.clientId && (
              <form action={confirmBookingPayment.bind(null, order.clientId, order.id)}>
                <Button type="submit" size="sm">
                  Platba zaznamenána, potvrdit termín
                </Button>
              </form>
            )}
          </>
        ) : order.status === "cancelled" ? (
          <StatusBadge status={order.refundCents != null ? "refunded" : "cancelled"} />
        ) : (
          <StatusBadge status="confirmed" />
        )}
        </>
      }
    />
  );
}
