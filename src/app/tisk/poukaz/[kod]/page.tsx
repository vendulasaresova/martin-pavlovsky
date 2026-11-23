import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GiftVoucherSheets } from "@/components/site/gift-voucher-print";
import { GiftVoucherPrintOptions } from "@/components/site/gift-voucher-print-options";
import { BackLink } from "@/design-system/atoms/back-link";
import { PrintButton } from "@/design-system/atoms/print-button";
import { getPublicGiftVoucher } from "@/lib/db/queries/gift-vouchers";
import { parseVoucherTheme, voucherCategoryForService } from "@/lib/gift-voucher-print";

export const metadata: Metadata = {
  title: "Dárkový poukaz k tisku",
  robots: { index: false, follow: false },
};

// The buyer's own copy of a paid voucher, to print or save as a PDF.
// Only an active voucher prints: a pending one isn't paid yet.
export default async function PrintVoucherPage({ params, searchParams }: PageProps<"/tisk/poukaz/[kod]">) {
  const { kod } = await params;
  const { motiv } = await searchParams;
  const voucher = await getPublicGiftVoucher(decodeURIComponent(kod));
  if (!voucher || voucher.status !== "active") notFound();
  const theme = parseVoucherTheme(motiv);
  const category = voucherCategoryForService(voucher.serviceSlug) ?? "masaze";

  return (
    <main className="flex flex-1 flex-col gap-6 bg-muted px-4 py-8 print:bg-transparent print:p-0">
      <div className="voucher-screen-only mx-auto flex w-full max-w-[440mm] flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackLink href={`/poukaz/${voucher.code}`}>Zpět na poukaz</BackLink>
          <PrintButton variant="default">Vytisknout nebo uložit PDF</PrintButton>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <GiftVoucherPrintOptions category={category} theme={theme} showCategory={false} />
          <span className="text-sm text-muted-foreground">
            A4 na výšku, oboustranně (otáčet podle delší strany). Pak poukaz vystřihni.
          </span>
        </div>
      </div>
      <GiftVoucherSheets
        theme={theme}
        vouchers={[
          {
            code: voucher.code,
            serial: null,
            category,
            validUntil: voucher.validUntil,
            dedication: voucher.dedication,
            unsold: false,
          },
        ]}
      />
    </main>
  );
}
