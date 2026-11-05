import Link from "next/link";

import { confirmFreeOrder, confirmPublicOrder } from "@/app/admin/clients/actions";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import type { PendingAssignmentOrder } from "@/lib/db/queries/payments";
import { formatValidity } from "@/lib/packages";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

// A balíček/plán waiting to be confirmed paid — whether a client requested
// it themselves (OrderPackageSheet) or the provider set it up by hand
// (createAssignment) and just hasn't ticked it paid yet. Confirming reuses
// RecordPaymentDialog as-is (editable amount + date, same as every other
// manually-confirmed payment) rather than a plain one-click button — the
// amount here isn't always obvious at a glance the way a booking's exact
// deposit is, and the date matters when a payment arrives near a month
// boundary.
export function AssignmentOrderCard({ order }: { order: PendingAssignmentOrder }) {
  const linkedStartsAt = order.linkedKonzultaceStartsAt
    ? new Date(order.linkedKonzultaceStartsAt)
    : null;

  return (
    <Card elevated>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Link href={`/admin/clients/${order.clientId}`} className="font-medium hover:underline">
            {order.clientName}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{order.serviceName}</Badge>
            {order.units != null && (
              <span className="text-sm text-muted-foreground">balíček {order.units}×</span>
            )}
          </div>
          <span className="text-sm text-muted-foreground">
            {formatPrice(order.priceCents, order.currency)}
            {order.validUntil && ` · ${formatValidity(order.validUntil).label}`}
          </span>
          {linkedStartsAt && (
            <span className="text-sm text-muted-foreground">
              + konzultace {formatCzechDayMonth(linkedStartsAt)} {formatCzechTime(linkedStartsAt)}{" "}
              (objednávka z webu)
            </span>
          )}
        </div>
        {order.priceCents === 0 ? (
          // Zdarma (e.g. Úvodní setkání) — nothing to record a payment
          // for, and RecordPaymentDialog refuses an amount of 0 anyway.
          <form action={confirmFreeOrder.bind(null, order.id)}>
            <Button type="submit" size="sm" variant="outline">
              Potvrdit
            </Button>
          </form>
        ) : linkedStartsAt ? (
          <RecordPaymentDialog
            assignmentId={order.id}
            defaultAmountKc={order.priceCents / 100}
            action={confirmPublicOrder}
            triggerLabel="Potvrdit celou objednávku"
          />
        ) : (
          <RecordPaymentDialog assignmentId={order.id} defaultAmountKc={order.priceCents / 100} />
        )}
      </CardContent>
    </Card>
  );
}
