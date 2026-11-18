import { SectionHeader } from "@/design-system/molecules/section-header";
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
import { GiftVoucherRow } from "@/components/admin/gift-voucher-row";
import { getGiftVouchersForProvider, getVoucherServices } from "@/lib/db/queries/gift-vouchers";
import { PageHeader } from "@/design-system/layout/page-header";
import { ItemList } from "@/design-system/molecules/list-item";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { Stat, StatGroup } from "@/design-system/molecules/stat";
import { formatPrice } from "@/lib/price";
import { PageContainer } from "@/design-system/layout/page-container";

function isThisMonth(dateIso: string) {
  const d = new Date(dateIso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export default async function AdminPaymentsPage() {
  const provider = await getCurrentProvider();
  const [payments, unpaid, orders, pendingAssignments, vouchers, voucherServices] = await Promise.all([
    getPaymentsForProvider(provider.id),
    getUnpaidAssignmentsSummary(provider.id),
    getBookingOrdersForProvider(provider.id),
    getPendingAssignmentOrders(provider.id),
    getGiftVouchersForProvider(provider.id),
    getVoucherServices(),
  ]);
  // Dárkové poukazy bought on the web, waiting for the transfer — the same
  // row (and confirm button) as on /admin/poukazy.
  const pendingVouchers = vouchers.filter((v) => v.status === "pending_payment");
  const services = voucherServices.map(({ id, name, voucherPriceCents }) => ({ id, name, priceCents: voucherPriceCents }));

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
  const pendingCount =
    stornoOrders.length + pendingOrders.length + pendingAssignments.length + pendingVouchers.length;

  return (
    <PageContainer>
      <PageHeader
        title="Platby a objednávky"
        description="Přehled napříč klienty. Platby chodí přes QR kód nebo hotově a tady je ručně potvrzuješ."
      />

      <Card>
        <CardContent>
          <StatGroup className="items-center">
            <Stat
              value={formatPrice(totalThisMonthCents, "CZK")}
              label={`tento měsíc · ${thisMonth.length} ${thisMonth.length === 1 ? "platba" : "plateb"}`}
            />
            <Stat value={formatPrice(totalAllTimeCents, "CZK")} label="celkem přijato" />
            <Stat
              value={unpaid.count > 0 ? formatPrice(unpaid.totalCents, "CZK") : "—"}
              label={`nezaplaceno · ${unpaid.count} ${unpaid.count === 1 ? "služba" : "služeb"}`}
            />
          </StatGroup>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2">
        <h2 className="text-h2">
          Objednávky{pendingCount > 0 && ` (${pendingCount})`}
        </h2>

        {pendingCount === 0 ? (
          <EmptyState>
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
            {pendingVouchers.map((voucher) => (
              <GiftVoucherRow key={voucher.id} voucher={voucher} services={services} />
            ))}
          </ItemList>
        )}
      </div>

      {/* The one shared money ledger (client_service_assignments purchases,
          and — via confirmBookingPayment's unified write — every confirmed
          booking from Objednávky above too, once it's simply paid and not
          cancelled, see bookingOrderBucket). Its own heading so it never
          reads as a continuation of Objednávky's empty state above it. */}
      {payments.length === 0 ? (
        <div className="flex flex-col gap-2">
          <SectionHeader title="Platby za služby" />
          <p className="text-muted-foreground">Zatím žádná platba.</p>
        </div>
      ) : (
        // The list owns its heading so its filters can sit on the heading's row.
        <PaymentHistoryList title="Platby za služby" payments={payments} />
      )}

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
    </PageContainer>
  );
}
