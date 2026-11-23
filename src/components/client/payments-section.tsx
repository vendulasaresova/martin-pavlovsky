import type { ReactNode } from "react";
import { Package } from "lucide-react";

import { OrderPackageSheet } from "@/components/client/order-package-sheet";
import { PaymentSheet } from "@/components/client/payment-sheet";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getClientAssignments } from "@/lib/db/queries/client-dashboard";
import {
  getLatestPaymentsByAssignment,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS,
} from "@/lib/db/queries/payments";
import { getOrderableCatalog } from "@/lib/db/queries/services";
import { formatCzechDayMonth } from "@/lib/date";
import { formatValidity } from "@/lib/packages";
import { buildOrderMessage, paymentQrDataUrl } from "@/lib/payment-qr";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { formatPrice } from "@/lib/price";

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-h2 text-foreground">{children}</h2>
  );
}

// "Tvoje služby" + "Historie plateb" — shared between the standalone
// /client/platby page and the profil page (which inlines this instead of
// making the client click through to see it, per session decision).
export async function ClientPaymentsSection({ clientId }: { clientId: string }) {
  const client = await getCurrentClient();
  const [assignments, orderableOptions] = await Promise.all([
    getClientAssignments(clientId),
    getOrderableCatalog(),
  ]);
  // > 0, not just !== null — a free service (Úvodní setkání, price_cents 0)
  // has nothing to pay or track here, and a 0 Kč QR code would be nonsense.
  const payable = assignments.filter((a) => a.priceCents !== null && a.priceCents > 0);
  // One QR per still-unpaid service — cheap to generate (no network call,
  // just a local encode), and means the drawer below doesn't need its own
  // server round-trip to show one.
  const qrByAssignment = new Map(
    await Promise.all(
      payable
        .filter((a) => !a.paidAt)
        .map(
          async (a) =>
            [
              a.id,
              await paymentQrDataUrl({
                amountCents: a.priceCents!,
                message: buildOrderMessage({ email: client.email, subject: a.serviceName }),
              }),
            ] as const
        )
    )
  );
  const latestPayments = await getLatestPaymentsByAssignment(
    payable.map((a) => a.id)
  );
  const history = [...latestPayments.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <>
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionLabel>Tvoje služby</SectionLabel>
          <OrderPackageSheet options={orderableOptions} />
        </div>
        {payable.length === 0 ? (
          <EmptyState variant="card" icon={<Package strokeWidth={1.5} />} title="Zatím žádná služba">
            Plán nebo balíček, který si objednáš, uvidíš tady i s platbou a platností.
          </EmptyState>
        ) : (
          <ItemList>
            {payable.map((assignment) => {
              const validity = assignment.validUntil ? formatValidity(assignment.validUntil) : null;
              return (
                <ListItem
                  key={assignment.id}
                  title={assignment.serviceName}
                  description={
                    <>
                      {formatPrice(assignment.priceCents!, assignment.currency)}
                      {assignment.units != null &&
                        ` · balíček ${assignment.units}× · ${assignment.unitsUsed} z ${assignment.units} vyčerpáno`}
                      {validity && (
                        <span className={validity.expired ? "block text-destructive" : "block"}>
                          {validity.label}
                        </span>
                      )}
                    </>
                  }
                  trailing={
                    assignment.paidAt ? (
                      <StatusBadge status="paid" />
                    ) : (
                      <PaymentSheet
                        serviceName={assignment.serviceName}
                        priceCents={assignment.priceCents!}
                        currency={assignment.currency}
                        qrDataUrl={qrByAssignment.get(assignment.id)!}
                      />
                    )
                  }
                />
              );
            })}
          </ItemList>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Historie plateb</SectionLabel>
        {history.length === 0 ? (
          <EmptyState>Zatím žádná platba.</EmptyState>
        ) : (
          <ItemList>
            {history.map((payment) => (
              <ListItem
                key={payment.id}
                title={formatPrice(payment.amountCents, payment.currency)}
                description={formatCzechDayMonth(new Date(payment.createdAt))}
                trailing={
                  <StatusBadge status={PAYMENT_STATUS[payment.status]}>
                    {PAYMENT_STATUS_LABEL[payment.status]}
                  </StatusBadge>
                }
              />
            ))}
          </ItemList>
        )}
      </section>
    </>
  );
}
