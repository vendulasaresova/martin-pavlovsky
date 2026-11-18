import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { FeatureList } from "@/design-system/molecules/feature-list";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { ServicesAccordion } from "@/components/site/services-accordion";
import { SiteButton } from "@/components/site/site-button";

export const metadata: Metadata = {
  title: "Výživa, trénink a masáže v Brně",
  description:
    "Výživové poradenství online i osobně, kondiční trénink v BlackField gym na náměstí SNP a masáže v Jundrově. Co každá služba obsahuje.",
  alternates: { canonical: "/sluzby" },
};

const FROM_ME = [
  "Plán dostaneš v aplikaci. Můžeš se k němu kdykoliv vrátit, i po skončení spolupráce. A klidně si ho vytisknout.",
  "Řeknu ti na rovinu, když něco nedává smysl, i kdyby to znamenalo míň sezení.",
  "Odpovím do 24 hodin v pracovní dny. Nebudeš čekat na zprávu celý týden.",
  "Drobné úpravy plánu jsou v ceně.",
];

const FROM_YOU = [
  "Pravdu o tom, co jíš, jak trénuješ a jak na tom jsi se zdravím. Na rovinu, bez výmluv.",
  "Zrušení termínu aspoň 24 hodin předem, ať ten čas můžu nabídnout někomu jinému, kdo čeká na volné místo.",
  "Snaha držet plán mezi sezeními i v rušném týdnu. Nemusí být dokonalá, jen upřímná.",
];

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Služby"
        title="Výživa, trénink, masáže."
        lead="Tři pilíře, jeden plán. Začít můžeš jedním, nebo je spojit do jednoho celku."
      >
        <InlineBookingCta>Domluvit úvodní setkání</InlineBookingCta>
        <SiteButton href="/cenik" variant="ghost">
          Ceník
        </SiteButton>
      </PageHero>

      <Section>
        <ServicesAccordion context="sluzby" />
      </Section>

      <Section eyebrow="Vzájemná dohoda" title="Co čekat ode mě, co čekám od tebe.">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-16">
          <div className="flex flex-col gap-3">
            <h3 className="text-h4">Ode mě</h3>
            <FeatureList items={FROM_ME} className="text-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-h4">Od tebe</h3>
            <FeatureList items={FROM_YOU} className="text-sm" />
          </div>
        </div>
      </Section>

    </>
  );
}
