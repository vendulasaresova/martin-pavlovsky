import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GiftVoucherSheets } from "@/components/site/gift-voucher-print";
import { BackLink } from "@/design-system/atoms/back-link";
import { PrintButton } from "@/design-system/atoms/print-button";
import { getPublicGiftVoucher } from "@/lib/db/queries/gift-vouchers";

export const metadata: Metadata = {
  title: "Dárkový poukaz k tisku",
  robots: { index: false, follow: false },
};

// The buyer's own copy of a paid voucher, to print or save as a PDF.
// Only an active voucher prints: a pending one isn't paid yet.
export default async function PrintVoucherPage({ params }: PageProps<"/tisk/poukaz/[kod]">) {
  const { kod } = await params;
  const voucher = await getPublicGiftVoucher(decodeURIComponent(kod));
  if (!voucher || voucher.status !== "active") notFound();

  return (
    <main className="flex flex-1 flex-col gap-6 bg-muted px-4 py-8 print:bg-transparent print:p-0">
      <div className="voucher-screen-only mx-auto flex w-full max-w-[297mm] flex-wrap items-center justify-between gap-3">
        <BackLink href={`/poukaz/${voucher.code}`}>
          Zpět na poukaz
        </BackLink>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            A4 na šířku. Přelož napůl, přední strana je vpravo.
          </span>
          <PrintButton variant="default">Vytisknout nebo uložit PDF</PrintButton>
        </div>
      </div>
      <GiftVoucherSheets
        vouchers={[
          {
            code: voucher.code,
            serial: null,
            serviceName: voucher.serviceName,
            priceCents: voucher.priceCents,
            validUntil: voucher.validUntil,
            dedication: voucher.dedication,
            unsold: false,
          },
        ]}
      />
    </main>
  );
}
