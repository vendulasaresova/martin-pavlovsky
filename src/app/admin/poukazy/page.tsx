import { ErrorBanner } from "@/components/admin/error-banner";
import { AddPrintedCodesDialog, CreateVoucherBatchDialog, IssueVoucherDialog } from "@/components/admin/gift-voucher-dialogs";
import { GiftVoucherRow } from "@/components/admin/gift-voucher-row";
import { PageContainer } from "@/design-system/layout/page-container";
import { PageHeader } from "@/design-system/layout/page-header";
import { Card, CardContent } from "@/design-system/molecules/card";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { ItemList } from "@/design-system/molecules/list-item";
import { Stat, StatGroup } from "@/design-system/molecules/stat";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getGiftVouchersForProvider, getVoucherServices, type AdminGiftVoucher } from "@/lib/db/queries/gift-vouchers";
import { formatPrice } from "@/lib/price";

function Group({ title, vouchers, services }: {
  title: string;
  vouchers: AdminGiftVoucher[];
  services: { id: string; name: string; priceCents: number }[];
}) {
  if (vouchers.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-h2">
        {title} ({vouchers.length})
      </h2>
      <ItemList variant="divided">
        {vouchers.map((v) => (
          <GiftVoucherRow key={v.id} voucher={v} services={services} />
        ))}
      </ItemList>
    </div>
  );
}

export default async function AdminGiftVouchersPage() {
  const provider = await getCurrentProvider();
  const [vouchers, voucherServices] = await Promise.all([
    getGiftVouchersForProvider(provider.id),
    getVoucherServices(),
  ]);
  const services = voucherServices.map(({ id, name, voucherPriceCents }) => ({ id, name, priceCents: voucherPriceCents }));

  const pending = vouchers.filter((v) => v.status === "pending_payment");
  const active = vouchers.filter((v) => v.status === "active");
  const unsold = vouchers.filter((v) => v.status === "inactive");
  const closed = vouchers.filter((v) => v.status === "redeemed" || v.status === "expired" || v.status === "cancelled");
  // Money actually taken for vouchers: paid ones, whatever happened next
  // (a cancelled one may have been refunded, so it's left out).
  const soldCents = vouchers
    .filter((v) => v.paidAt && v.status !== "cancelled")
    .reduce((sum, v) => sum + (v.priceCents ?? 0), 0);

  return (
    <PageContainer>
      <PageHeader
        title="Dárkové poukazy"
        description="Poukaz zní na jednu službu a platí 12 měsíců od zaplacení. Obdarovaný ho uplatní na martinpavlovsky.cz/poukaz, kde si rovnou vybere termín."
        actions={
          <div className="flex items-center gap-2">
            <AddPrintedCodesDialog />
            <CreateVoucherBatchDialog />
            <IssueVoucherDialog services={services} />
          </div>
        }
      />

      <ErrorBanner />

      {vouchers.length === 0 ? (
        <EmptyState variant="card" title="Zatím žádný poukaz">
          Vytiskni sadu poukazů třeba do fitka, nebo vystav jeden konkrétní. Na webu si je lidé můžou koupit i sami.
        </EmptyState>
      ) : (
        <>
          <Card>
            <CardContent>
              <StatGroup className="items-center">
                <Stat value={String(active.length)} label="aktivních, čeká na uplatnění" />
                <Stat value={String(unsold.length)} label="vytištěných, neprodaných" />
                <Stat value={formatPrice(soldCents)} label="prodáno celkem" />
              </StatGroup>
            </CardContent>
          </Card>

          <Group title="Čeká na platbu" vouchers={pending} services={services} />
          <Group title="Aktivní" vouchers={active} services={services} />
          <Group title="Neprodané" vouchers={unsold} services={services} />
          <Group title="Uplatněné, propadlé a zrušené" vouchers={closed} services={services} />
        </>
      )}
    </PageContainer>
  );
}
