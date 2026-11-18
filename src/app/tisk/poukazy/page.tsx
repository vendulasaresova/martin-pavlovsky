import type { Metadata } from "next";

import { GiftVoucherSheets } from "@/components/site/gift-voucher-print";
import { BackLink } from "@/design-system/atoms/back-link";
import { PrintButton } from "@/design-system/atoms/print-button";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getGiftVouchersByIds } from "@/lib/db/queries/gift-vouchers";

export const metadata: Metadata = {
  title: "Tisk poukazů",
  robots: { index: false, follow: false },
};

// Admin print view for one or more vouchers (/tisk/poukazy?ids=a,b,c):
// outside the admin layout so nothing but the sheets ends up on paper.
export default async function PrintVouchersPage({ searchParams }: PageProps<"/tisk/poukazy">) {
  const provider = await getCurrentProvider();
  const { ids } = await searchParams;
  const idList = String(ids ?? "")
    .split(",")
    .filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const vouchers = await getGiftVouchersByIds(provider.id, idList);

  return (
    <main className="flex flex-1 flex-col gap-6 bg-muted px-4 py-8 print:bg-transparent print:p-0">
      <div className="voucher-screen-only mx-auto flex w-full max-w-[297mm] flex-wrap items-center justify-between gap-3">
        <BackLink href="/admin/poukazy">
          Zpět na poukazy
        </BackLink>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            A4 na šířku, jednostranně. Přelož napůl, přední strana je vpravo.
          </span>
          <PrintButton variant="default">
            {vouchers.length > 1 ? `Vytisknout ${vouchers.length} poukazů` : "Vytisknout"}
          </PrintButton>
        </div>
      </div>
      {vouchers.length === 0 ? (
        <p className="text-center text-muted-foreground">Žádný poukaz k tisku.</p>
      ) : (
        <GiftVoucherSheets
          vouchers={vouchers
            .filter((v) => v.status === "inactive" || v.status === "active")
            .map((v) => ({
              code: v.code,
              serial: v.serial,
              serviceName: v.serviceName,
              priceCents: v.priceCents,
              validUntil: v.status === "active" ? v.validUntil : null,
              dedication: v.dedication,
              unsold: v.status === "inactive",
            }))}
        />
      )}
    </main>
  );
}
