// One rule for "does this objednávka still wait for a payment, and how
// much", shared by every place that shows or counts it: the dashboard's
// "Vyžaduje pozornost", the Platby page and the client's Objednávky tab.
//
// The payment belongs to the objednávka (client_service_assignments). A
// booking made in the client zone (create_client_booking_for_service) gets
// a single-session objednávka of its own (units 1) and carries what the
// client pays by QR on the termín (deposit_amount_cents: the full price, or
// a 200 Kč záloha with the rest in cash on the spot). Confirming the
// objednávka paid settles that termín too (markOrderPaid in
// admin/clients/actions.ts), so it's one item, one button, wherever it shows.

export type OrderBooking = {
  id: string;
  startsAt: string;
  // When it was booked: the 24h hold on the slot counts from here.
  createdAt?: string;
  status: string;
  depositAmountCents: number | null;
  cashRemainderCents: number | null;
};

export type OrderPaymentState =
  | { kind: "paid" }
  // 0 Kč (Úvodní setkání): nothing to collect, just a "Potvrdit".
  | { kind: "free" }
  // The Konzultace half of a plán+konzultace bundle: settles with the plán.
  | { kind: "bundled" }
  // A single-session booking that was cancelled before it was paid: nothing owed.
  | { kind: "cancelled" }
  | {
      kind: "awaiting";
      // What to collect now: the booking's QR amount for a booking, else the price.
      amountCents: number;
      // The termín this payment is for (single-session objednávky only).
      booking: OrderBooking | null;
    };

export function orderPaymentState(
  order: { priceCents: number | null; paidAt: string | Date | null; units: number | null },
  bookings: OrderBooking[]
): OrderPaymentState {
  if (order.paidAt) return { kind: "paid" };
  if (order.priceCents === null) return { kind: "bundled" };
  if (order.priceCents === 0) return { kind: "free" };

  // A balíček is paid as a whole, at its own price, whatever its sessions
  // say; only a single-session objednávka is about one particular termín.
  if (order.units !== 1) {
    return { kind: "awaiting", amountCents: order.priceCents, booking: null };
  }

  const paidByQr = bookings.filter((b) => b.depositAmountCents != null);
  if (paidByQr.length === 0) {
    return { kind: "awaiting", amountCents: order.priceCents, booking: null };
  }
  const live = paidByQr.find((b) => b.status !== "cancelled");
  if (!live) return { kind: "cancelled" };
  return { kind: "awaiting", amountCents: live.depositAmountCents!, booking: live };
}
