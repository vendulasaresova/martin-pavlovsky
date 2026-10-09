import type { Metadata } from "next";

import { GiftVoucherForm } from "@/components/site/gift-voucher-form";
import { Eyebrow } from "@/components/ui/eyebrow";

export const metadata: Metadata = {
  title: "Dárkový poukaz na trénink, výživu nebo masáž",
  description:
    "Dárkový poukaz na osobní trénink, nutriční plán nebo masáž v Brně. Vyber částku nebo konkrétní službu, zbytek domluvíme spolu.",
  alternates: { canonical: "/poukazky" },
};

// Same dark-hero-with-form shape as /rezervace, not the usual PageHero +
// Section pages — this page has one job. No Stripe account yet (see
// payments.isMock), so the form is a request, not a checkout — see
// GiftVoucherForm's own comment and create_gift_voucher_request (0073).
export default function GiftVouchersPage() {
  return (
    <section className="flex flex-1 flex-col bg-inverse text-inverse-foreground">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
        <Eyebrow className="text-inverse-foreground/50">Dárkový poukaz</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
          Daruj trénink, plán nebo masáž.
        </h1>
        <p className="max-w-md opacity-70 text-pretty">
          Vyber částku, kterou si vybere sám, nebo rovnou konkrétní službu.
          Napiš mi, pro koho poukaz je, a ozvu se ti do 24 hodin v pracovní
          dny, abychom domluvili platbu i předání.
        </p>

        <div className="mt-2 w-full max-w-xl">
          <GiftVoucherForm />
        </div>

        <p className="text-sm opacity-70">
          Nevíš si rady s výběrem?{" "}
          <a
            href="mailto:martinpavlovsky@email.cz"
            className="underline underline-offset-4 hover:no-underline"
          >
            Napiš na e-mail
          </a>
          , poradím.
        </p>
      </div>
    </section>
  );
}
