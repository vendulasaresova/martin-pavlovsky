import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { lookupVoucher } from "@/app/(marketing)/poukaz/actions";
import { GiftVoucherBuySheet } from "@/components/site/gift-voucher-buy-sheet";
import { GiftVoucherOffers } from "@/components/site/gift-voucher-offers";
import { Input } from "@/design-system/atoms/input";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { Field } from "@/design-system/molecules/field";
import { getVoucherServices } from "@/lib/db/queries/gift-vouchers";
import { GIFT_VOUCHER_VALID_MONTHS, normalizeVoucherCode } from "@/lib/gift-vouchers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dárkový poukaz",
  description: "Daruj masáž, trénink nebo výživový plán. Poukaz platí 12 měsíců a obdarovaný si termín vybere sám.",
  alternates: { canonical: "/poukaz" },
};

// The voucher's front door: the QR on a printed voucher lands on
// /poukaz/[kód] directly (or /poukaz?kod=…, the vouchers printed outside
// the app), typed codes come through the form here, and anyone can buy a
// new voucher.
export default async function GiftVoucherPage({ searchParams }: PageProps<"/poukaz">) {
  const { kod, code } = await searchParams;
  const fromQr = [kod, code].flat().find((v): v is string => !!v?.trim());
  if (fromQr) redirect(`/poukaz/${encodeURIComponent(normalizeVoucherCode(fromQr))}`);

  const voucherServices = await getVoucherServices();
  const services = voucherServices.map(({ id, name, voucherPriceCents }) => ({ id, name, priceCents: voucherPriceCents }));

  return (
    <>
      <PageHero
        eyebrow="Dárkový poukaz"
        title="Daruj čas pro sebe."
        lead={`Masáž, trénink nebo výživový plán. Poukaz platí ${GIFT_VOUCHER_VALID_MONTHS} měsíců a obdarovaný si termín vybere sám.`}
      >
        <GiftVoucherBuySheet services={services} trigger="Koupit poukaz" />
      </PageHero>

      <Section title="Na co může poukaz být" description="Poukaz zní na jednu službu. Obdarovaný si termín vybere sám, až se mu to hodí.">
        <GiftVoucherOffers services={voucherServices} />
      </Section>

      <Section
        title="Máš poukaz?"
        description="Zadej kód z poukazu. Uvidíš, na co platí, a rovnou si vybereš termín."
      >
        <form action={lookupVoucher} className="flex max-w-md flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Kód poukazu" htmlFor="voucher-code" className="flex-1">
            <Input id="voucher-code" name="code" placeholder="MP-26-XXXXX" autoComplete="off" autoCapitalize="characters" required />
          </Field>
          <SubmitButton size="xl">Ověřit kód</SubmitButton>
        </form>
      </Section>
    </>
  );
}
