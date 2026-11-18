import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { BookingCtaBanner } from "@/components/site/booking-cta-banner";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { ServiceSteps } from "@/components/site/service-steps";

export const metadata: Metadata = {
  title: "Jak probíhá spolupráce",
  description:
    "Spolupráce krok za krokem: od úvodního setkání zdarma přes plán na míru po pravidelné konzultace.",
  alternates: { canonical: "/jak-to-probiha" },
};

const STEPS: { title: string; body: string; tag?: string }[] = [
  {
    title: "Úvodní setkání",
    body: "Krátký online hovor, cca 15 minut. Řekneme si, co od spolupráce čekáš, jaké služby nabízím a co by ti dávalo smysl. Když to sedne, rovnou domluvíme konzultaci.",
    tag: "Zdarma, nepovinné",
  },
  {
    title: "Vstupní anamnéza",
    body: "U výživy nejdřív podrobná vstupní anamnéza, ať konzultace jde rovnou k věci.",
  },
  {
    title: "Konzultace",
    body: "Tady už jdeme do hloubky: cíle, výchozí stav, omezení a tvůj reálný týden. U výživy k tomu měření složení těla na InBody.",
  },
  {
    title: "Plán na míru",
    body: "Do pár dní ho máš v klientské zóně, v telefonu i na počítači.",
  },
  {
    title: "Společná práce",
    body: "Držíš se plánu. Osobní setkání si přidáš, když budeš chtít. Kontakt udržujeme i mezi sezeními.",
  },
  {
    title: "Vyhodnocení",
    body: "Pravidelně zhodnotíme, co funguje, a podle toho upravíme směr. U výživy se znovu změříš na InBody.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="Jak to probíhá"
        title="Několik kroků, žádná překvapení."
        lead="Žádný závazek na rok dopředu. Začneme úvodním setkáním a pokračujeme, jen když to sedne oběma."
      >
        <InlineBookingCta>Domluvit úvodní setkání</InlineBookingCta>
      </PageHero>

      <Section eyebrow="Průběh spolupráce" title="Od první zprávy k pravidelným sezením.">
        {/* Same hairline-divided steps list as a service detail page
            (/sluzby/[id]) — identical component, so the numbering and
            typography can't drift between the two. */}
        <div className="max-w-2xl">
          <ServiceSteps steps={STEPS} />
        </div>
      </Section>

      <BookingCtaBanner />
    </>
  );
}
