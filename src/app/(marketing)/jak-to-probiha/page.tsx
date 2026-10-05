import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { CtaBanner, PageHero, Section } from "@/components/site/page-section";
import { ServiceSteps } from "@/components/site/service-steps";

export const metadata: Metadata = {
  title: "Jak to probíhá",
  description:
    "Průběh spolupráce v pěti krocích: od nezávazného úvodního setkání po pravidelná sezení.",
};

const STEPS = [
  {
    title: "Úvodní setkání",
    body: "Krátký nezávazný hovor, cca 15–20 minut — co řešíš a jestli si sedneme. Online přes Google Meet, nebo osobně po domluvě.",
  },
  {
    title: "Vstupní konzultace",
    body: "Tady už jdeme do hloubky: cíle, výchozí stav, omezení a tvůj reálný týden. U výživy k tomu měření složení těla na InBody.",
  },
  {
    title: "Plán na míru",
    body: "Do pár dní ho máš v klientské zóně. Projdeme ho spolu — nejen co dělat, ale i proč.",
  },
  {
    title: "Společná práce",
    body: "Trénuješ podle plánu, k tomu volitelně osobky nebo masáže. Kontakt i mezi sezeními.",
  },
  {
    title: "Vyhodnocení",
    body: "Po každém bloku znovu InBody a další směr — přitvrdit, zklidnit, změnit cíl.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="Jak to probíhá"
        title="Pět kroků, žádná překvapení."
        lead="Žádný závazek na půl roku dopředu. Začneme úvodním setkáním a pokračujeme, jen když to sedne oběma."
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

      <CtaBanner />
    </>
  );
}
