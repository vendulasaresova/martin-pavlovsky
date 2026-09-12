import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  getPaymentsForProvider,
  getUnpaidAssignmentsSummary,
  PAYMENT_STATUS_LABEL,
  paymentSourceLabel,
  paymentStatusBadgeVariant,
} from "@/lib/db/queries/payments";
import { formatCzechDayMonth } from "@/lib/date";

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
  const [payments, unpaid] = await Promise.all([
    getPaymentsForProvider(provider.id),
    getUnpaidAssignmentsSummary(provider.id),
  ]);

  const succeeded = payments.filter((p) => p.status === "succeeded");
  // Every succeeded payment so far has been CZK (no multi-currency support
  // yet — client_service_assignments.currency defaults to CZK everywhere),
  // so a single running total is safe; if that ever changes this needs to
  // split the sum per currency instead of silently mixing them.
  const totalAllTimeCents = succeeded.reduce((sum, p) => sum + p.amountCents, 0);
  const thisMonth = succeeded.filter((p) => isThisMonth(p.paidAt ?? p.createdAt));
  const totalThisMonthCents = thisMonth.reduce((sum, p) => sum + p.amountCents, 0);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Platby</h1>
        <p className="text-sm text-muted-foreground">
          Přehled napříč klienty. Stripe účet zatím není napojený — vše
          označené &quot;mock&quot; je simulovaná platba.
        </p>
      </div>

      <Card elevated>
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

      {payments.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádná platba.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {payments.map((payment) => (
            <Card key={payment.id} elevated>
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  {payment.clientId ? (
                    <Link
                      href={`/admin/clients/${payment.clientId}`}
                      className="font-medium hover:underline"
                    >
                      {payment.clientName}
                    </Link>
                  ) : (
                    <span className="font-medium">{payment.clientName}</span>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {payment.serviceName} ·{" "}
                    {formatCzechDayMonth(new Date(payment.createdAt))} ·{" "}
                    {paymentSourceLabel(payment)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium tabular-nums">
                    {formatPrice(payment.amountCents, payment.currency)}
                  </span>
                  <Badge variant={paymentStatusBadgeVariant(payment.status)}>
                    {PAYMENT_STATUS_LABEL[payment.status]}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
