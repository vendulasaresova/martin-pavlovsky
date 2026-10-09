import { CancelVoucherRequestButton } from "@/components/admin/cancel-voucher-request-button";
import { FulfillVoucherDialog } from "@/components/admin/fulfill-voucher-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCzechDayMonth } from "@/lib/date";
import {
  getVoucherRequestsForProvider,
  VOUCHER_STATUS_LABEL,
  voucherStatusBadgeVariant,
} from "@/lib/db/queries/vouchers";
import { getServiceContent } from "@/lib/services-content";

function formatPrice(cents: number) {
  return `${(cents / 100).toLocaleString("cs-CZ")} Kč`;
}

// request.serviceId is one of SERVICES_CONTENT's ids, not service_types.id
// — see the gift_voucher_requests schema.ts comment for why.
function optionLabel(request: Awaited<ReturnType<typeof getVoucherRequestsForProvider>>[number]) {
  if (request.optionType === "amount") {
    return request.amountCents ? formatPrice(request.amountCents) : "Částka";
  }
  return getServiceContent(request.serviceId ?? "")?.name ?? request.serviceId ?? "Služba";
}

export default async function AdminVouchersPage() {
  const requests = await getVoucherRequestsForProvider();
  const newRequests = requests.filter((r) => r.status === "new");
  const resolvedRequests = requests.filter((r) => r.status !== "new");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Poukázky</h1>
        <p className="text-sm text-muted-foreground">
          Žádosti o dárkový poukaz z webu. Stripe účet zatím není napojený —
          platbu i předání poukazu domlouváš s kupujícím sám, pak žádost
          označíš jako vyřízenou.
        </p>
      </div>

      {requests.length === 0 ? (
        <p className="text-muted-foreground">Zatím žádná žádost.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {newRequests.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">
                Nové ({newRequests.length})
              </h2>
              {newRequests.map((request) => (
                <Card key={request.id} elevated>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{request.buyerName}</span>
                      <span className="text-sm text-muted-foreground">
                        {request.buyerEmail}
                        {request.buyerPhone ? ` · ${request.buyerPhone}` : ""}
                        {" · "}
                        {formatCzechDayMonth(new Date(request.createdAt))}
                      </span>
                      {(request.recipientName || request.note) && (
                        <span className="text-sm text-muted-foreground">
                          {request.recipientName ? `Pro: ${request.recipientName}` : ""}
                          {request.recipientName && request.note ? " · " : ""}
                          {request.note ?? ""}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium tabular-nums">
                        {optionLabel(request)}
                      </span>
                      <CancelVoucherRequestButton requestId={request.id} />
                      <FulfillVoucherDialog requestId={request.id} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {resolvedRequests.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">Vyřízené</h2>
              {resolvedRequests.map((request) => (
                <Card key={request.id} elevated>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{request.buyerName}</span>
                      <span className="text-sm text-muted-foreground">
                        {request.buyerEmail}
                        {" · "}
                        {formatCzechDayMonth(new Date(request.createdAt))}
                        {request.voucherCode ? ` · kód ${request.voucherCode}` : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium tabular-nums">
                        {optionLabel(request)}
                      </span>
                      <Badge variant={voucherStatusBadgeVariant(request.status)}>
                        {VOUCHER_STATUS_LABEL[request.status]}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
