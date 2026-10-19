import type { ReactNode } from "react";

import { PaymentSheet } from "@/components/client/payment-sheet";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getClientAssignments } from "@/lib/db/queries/client-dashboard";
import {
  getLatestPaymentsByAssignment,
  PAYMENT_STATUS_LABEL,
  paymentStatusBadgeVariant,
} from "@/lib/db/queries/payments";
import { formatCzechDayMonth } from "@/lib/date";
import { formatValidity } from "@/lib/packages";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-lg font-semibold tracking-tight text-foreground">{children}</h2>
  );
}

// "Tvoje služby" + "Historie plateb" — shared between the standalone
// /client/platby page and the profil page (which inlines this instead of
// making the client click through to see it, per session decision).
export async function ClientPaymentsSection({ clientId }: { clientId: string }) {
  const assignments = await getClientAssignments(clientId);
  const payable = assignments.filter((a) => a.priceCents !== null);
  const latestPayments = await getLatestPaymentsByAssignment(
    payable.map((a) => a.id)
  );
  const history = [...latestPayments.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <>
      <section className="flex flex-col gap-4">
        <SectionLabel>Tvoje služby</SectionLabel>
        {payable.length === 0 ? (
          <Card className="rounded-2xl border-dashed">
            <CardContent className="text-sm text-muted-foreground">
              Zatím nemáš žádnou placenou službu.
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {payable.map((assignment) => (
              <Card key={assignment.id} className="rounded-2xl">
                <CardContent className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">
                      {assignment.serviceName}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {formatPrice(assignment.priceCents!, assignment.currency)}
                      {assignment.units && ` · balíček ${assignment.units}×`}
                    </span>
                    {assignment.validUntil && (
                      <span
                        className={
                          formatValidity(assignment.validUntil).expired
                            ? "text-sm text-destructive"
                            : "text-sm text-muted-foreground"
                        }
                      >
                        {formatValidity(assignment.validUntil).label}
                      </span>
                    )}
                  </div>
                  {assignment.paidAt ? (
                    <Badge variant="wine">Zaplaceno</Badge>
                  ) : (
                    <PaymentSheet
                      assignmentId={assignment.id}
                      serviceName={assignment.serviceName}
                      priceCents={assignment.priceCents!}
                      currency={assignment.currency}
                    />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Historie plateb</SectionLabel>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Zatím žádná platba.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {history.map((payment) => (
              <Card key={payment.id} className="rounded-2xl">
                <CardContent className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">
                    {formatCzechDayMonth(new Date(payment.createdAt))}
                  </span>
                  <span className="text-sm font-medium tabular-nums text-foreground">
                    {formatPrice(payment.amountCents, payment.currency)}
                  </span>
                  <Badge variant={paymentStatusBadgeVariant(payment.status)}>
                    {PAYMENT_STATUS_LABEL[payment.status]}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
