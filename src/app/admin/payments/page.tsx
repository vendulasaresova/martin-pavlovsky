import { AssignmentOrderCard } from "@/components/admin/assignment-order-card";
import { BookingOrderCard, bookingOrderBucket } from "@/components/admin/booking-order-card";
import { BookingOrdersHistory } from "@/components/admin/booking-orders-history";
import { PaymentHistoryList } from "@/components/admin/payment-history-list";
import { Card, CardContent } from "@/design-system/molecules/card";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  getBookingOrdersForProvider,
  getPaymentsForProvider,
  getPendingAssignmentOrders,
  getUnpaidAssignmentsSummary,
} from "@/lib/db/queries/payments";
import { PageHeader } from "@/design-system/layout/page-header";
import { ItemList } from "@/design-system/molecules/list-item";
import { EmptyState } from "@/design-system/molecules/empty-state";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

function StatBlock({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-2xl font-medium tracking-tight">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function isThisMonth(dateIso: string) {
  const d = new Date(dateIso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export default async function AdminPaymentsPage() {
  const provider = await getCurrentProvider();
  const [payments, unpaid, orders, pendingAssignments] = await Promise.all([
    getPaymentsForProvider(provider.id),
    getUnpaidAssignmentsSummary(provider.id),
    getBookingOrdersForProvider(provider.id),
    getPendingAssignmentOrders(provider.id),
  ]);

  const succeeded = payments.filter((p) => p.status === "succeeded");
  // Every succeeded payment so far has been CZK (no multi-currency support
  // yet — client_service_assignments.currency defaults to CZK everywhere),
  // so a single running total is safe; if that ever changes this needs to
  // split the sum per currency instead of silently mixing them.
  const totalAllTimeCents = succeeded.reduce((sum, p) => sum + p.amountCents, 0);
  const thisMonth = succeeded.filter((p) => isThisMonth(p.paidAt ?? p.createdAt));
  const totalThisMonthCents = thisMonth.reduce((sum, p) => sum + p.amountCents, 0);

  const pendingOrders = orders.filter((o) => bookingOrderBucket(o) === "pending");
  const stornoOrders = orders.filter((o) => bookingOrderBucket(o) === "storno");
  // Only cancelled bookings land here — a simply-confirmed one has nothing
  // left to show that Platby za služby doesn't already (see
  // bookingOrderBucket's own comment).
  const cancelledOrders = orders.filter((o) => bookingOrderBucket(o) === "history");
  const pendingCount = stornoOrders.length + pendingOrders.length + pendingAssignments.length;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <PageHeader
        title="Platby a objednávky"
        description="Přehled napříč klienty. Platby chodí přes QR kód nebo hotově — ty tady ručně potvrzuješ."
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <StatBlock
            value={formatPrice(totalThisMonthCents, "CZK")}
            label={`tento měsíc · ${thisMonth.length} ${thisMonth.length === 1 ? "platba" : "plateb"}`}
          />
          <StatBlock value={formatPrice(totalAllTimeCents, "CZK")} label="celkem přijato" />
          <StatBlock
            value={unpaid.count > 0 ? formatPrice(unpaid.totalCents, "CZK") : "—"}
            label={`nezaplaceno · ${unpaid.count} ${unpaid.count === 1 ? "služba" : "služeb"}`}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2">
        <h2 className="text-h2">
          Objednávky{pendingCount > 0 && ` (${pendingCount})`}
        </h2>

        {pendingCount === 0 ? (
          <EmptyState variant="card">
            Nic tu teď nečeká na vyřízení. Potvrzené objednávky jsou v Platbách za služby níž.
          </EmptyState>
        ) : (
          <ItemList variant="divided">
            {/* Storno first — money owed back out is the most
                time-sensitive thing here, ahead of a payment that's merely
                not in yet. One flat list instead of a separate boxed-off
                section for storno: the destructive badge on each row
                already marks it out, without a whole second container to
                visually track a booking through as it moves from "čeká na
                platbu" to "čeká na vrácení". */}
            {stornoOrders.map((order) => (
              <BookingOrderCard key={order.id} order={order} />
            ))}
            {pendingOrders.map((order) => (
              <BookingOrderCard key={order.id} order={order} />
            ))}
            {pendingAssignments.map((order) => (
              <AssignmentOrderCard key={order.id} order={order} />
            ))}
          </ItemList>
        )}
      </div>

      {/* The one shared money ledger (client_service_assignments purchases,
          and — via confirmBookingPayment's unified write — every confirmed
          booking from Objednávky above too, once it's simply paid and not
          cancelled, see bookingOrderBucket). Its own heading so it never
          reads as a continuation of Objednávky's empty state above it. */}
      <div className="flex flex-col gap-2">
        <h2 className="text-h2">Platby za služby</h2>
        {payments.length === 0 ? (
          <p className="text-muted-foreground">Zatím žádná platba.</p>
        ) : (
          <PaymentHistoryList payments={payments} />
        )}
      </div>

      {/* Below Platby za služby, not next to Objednávky — a cancelled
          booking is closed-out history by the time it lands here (refunded,
          or nothing to refund), same as every payment above it, not
          something that still needs attention the way Objednávky's own
          rows do. */}
      {cancelledOrders.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-h2">
            Zrušené objednávky ({cancelledOrders.length})
          </h2>
          <BookingOrdersHistory orders={cancelledOrders} />
        </div>
      )}
    </div>
  );
}
