
import { confirmFreeOrder } from "@/app/admin/clients/actions";
import { BookingHoldCountdown } from "@/components/admin/booking-hold-countdown";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { Badge } from "@/design-system/atoms/badge";
import { Button } from "@/design-system/atoms/button";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import type { PendingAssignmentOrder } from "@/lib/db/queries/payments";
import { formatValidity } from "@/lib/packages";
import { ListItem } from "@/design-system/molecules/list-item";
import { formatPrice } from "@/lib/price";

// One objednávka waiting for its payment on the Platby page ("Čeká na
// platbu", see lib/order-payment.ts): a balíček/plán, or a termín booked in
// the client zone (then with its date, QR amount and the 24h hold on the
// slot). "Zaplaceno" opens RecordPaymentDialog with the amount to collect
// and today's date prefilled; recordManualPayment settles the objednávka,
// its termín and a linked plán+konzultace half together.
export function AssignmentOrderCard({ order }: { order: PendingAssignmentOrder }) {
  const linkedStartsAt = order.linkedKonzultaceStartsAt
    ? new Date(order.linkedKonzultaceStartsAt)
    : null;
  const booking = order.booking;
  const bookingStartsAt = booking ? new Date(booking.startsAt) : null;

  return (
    <ListItem
      href={`/admin/clients/${order.clientId}?tab=objednavky`}
      title={order.clientName}
      meta={
        <>
          <Badge variant="outline">{order.serviceName}</Badge>
          {order.units != null && order.units > 1 && (
            <span className="text-sm text-muted-foreground">balíček {order.units}×</span>
          )}
        </>
      }
      description={
        <>
          {bookingStartsAt && `${formatCzechDayMonth(bookingStartsAt)}, ${formatCzechTime(bookingStartsAt)} · `}
          {booking?.cashRemainderCents != null
            ? `Záloha ${formatPrice(order.amountCents, order.currency)} · doplatek ${formatPrice(booking.cashRemainderCents, order.currency)} hotově`
            : formatPrice(order.amountCents, order.currency)}
          {order.validUntil && ` · ${formatValidity(order.validUntil).label}`}
          {linkedStartsAt && (
            <span className="block">
              + konzultace {formatCzechDayMonth(linkedStartsAt)} {formatCzechTime(linkedStartsAt)} (objednávka z webu)
            </span>
          )}
          {booking?.createdAt && (
            <span className="block">
              <BookingHoldCountdown createdAt={booking.createdAt} />
            </span>
          )}
        </>
      }
      trailing={
        order.priceCents === 0 ? (
          // Zdarma (e.g. Úvodní setkání) — nothing to record a payment
          // for, and RecordPaymentDialog refuses an amount of 0 anyway.
          <form action={confirmFreeOrder.bind(null, order.id)}>
            <Button type="submit" size="sm" variant="outline">
              Potvrdit
            </Button>
          </form>
        ) : (
          <RecordPaymentDialog assignmentId={order.id} defaultAmountKc={order.amountCents / 100} />
        )
      }
    />
  );
}
