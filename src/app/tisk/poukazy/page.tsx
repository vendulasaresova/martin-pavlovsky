import type { Metadata } from "next";

import { GiftVoucherSheets } from "@/components/site/gift-voucher-print";
import { GiftVoucherPrintOptions } from "@/components/site/gift-voucher-print-options";
import { BackLink } from "@/design-system/atoms/back-link";
import { PrintButton } from "@/design-system/atoms/print-button";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getGiftVouchersByIds } from "@/lib/db/queries/gift-vouchers";
import { parseVoucherCategory, parseVoucherTheme, voucherCategoryForService } from "@/lib/gift-voucher-print";

export const metadata: Metadata = {
  title: "Tisk poukazů",
  robots: { index: false, follow: false },
};

// Admin print view for one or more vouchers (/tisk/poukazy?ids=a,b,c):
// outside the admin layout so nothing but the sheets ends up on paper.
// ?kategorie= picks the sheet for vouchers without a service yet (a sold
// one follows its service), ?motiv= the look.
export default async function PrintVouchersPage({ searchParams }: PageProps<"/tisk/poukazy">) {
  const provider = await getCurrentProvider();
  const { ids, kategorie, motiv } = await searchParams;
  const idList = String(ids ?? "")
    .split(",")
    .filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const vouchers = (await getGiftVouchersByIds(provider.id, idList)).filter(
    (v) => v.status === "inactive" || v.status === "active"
  );
  const theme = parseVoucherTheme(motiv);
  const chosen = parseVoucherCategory(kategorie);
  const needsCategory = vouchers.some((v) => !voucherCategoryForService(v.serviceSlug));
  const category = chosen ?? "masaze";

  return (
    <main className="flex flex-1 flex-col gap-6 bg-muted px-4 py-8 print:bg-transparent print:p-0">
      <div className="voucher-screen-only mx-auto flex w-full max-w-[440mm] flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackLink href="/admin/poukazy">Zpět na poukazy</BackLink>
          <PrintButton variant="default">
            {vouchers.length > 1 ? `Vytisknout ${vouchers.length} poukazů` : "Vytisknout"}
          </PrintButton>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <GiftVoucherPrintOptions category={category} theme={theme} showCategory={needsCategory} />
          <span className="text-sm text-muted-foreground">
            A4 na výšku, oboustranně (otáčet podle delší strany). Pak rozstřihni na 4 poukazy.
          </span>
        </div>
      </div>
      {vouchers.length === 0 ? (
        <p className="text-center text-muted-foreground">Žádný poukaz k tisku.</p>
      ) : (
        <GiftVoucherSheets
          theme={theme}
          vouchers={vouchers.map((v) => ({
            code: v.code,
            serial: v.serial,
            category: voucherCategoryForService(v.serviceSlug) ?? category,
            validUntil: v.status === "active" ? v.validUntil : null,
            dedication: v.dedication,
            unsold: v.status === "inactive",
          }))}
        />
      )}
    </main>
  );
}
