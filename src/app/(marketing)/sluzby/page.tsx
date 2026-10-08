import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { FeatureList, PageHero, Section } from "@/components/site/page-section";
import { ServicesList } from "@/components/site/services-list";
import { SiteButton } from "@/components/site/site-button";
import { SERVICES_CONTENT } from "@/lib/services-content";

export const metadata: Metadata = {
  title: "Výživa, trénink a masáže v Brně",
  description:
    "Výživové poradenství online i osobně, kondiční trénink v BlackField gym na náměstí SNP a masáže v Jundrově. Co každá služba obsahuje.",
  alternates: { canonical: "/sluzby" },
};

const FROM_ME = [
  "Odpovím do 24 hodin v pracovní dny. Nebudeš čekat na zprávu celý týden.",
  "Řeknu ti na rovinu, když něco nedává smysl, i kdyby to znamenalo míň sezení.",
  "Plán dostaneš v aplikaci. Můžeš se k němu kdykoliv vrátit, i po skončení spolupráce. A klidně si ho vytisknout.",
];

const FROM_YOU = [
  "Upřímné informace o zdraví, návycích a tom, co doopravdy jíš a jak opravdu trénuješ — i ty nepříjemné.",
  "Zrušení aspoň 24 hodin předem, ať ten čas můžu nabídnout někomu jinému, kdo čeká na termín.",
  "Snaha držet plán mezi sezeními i v rušném týdnu — nemusí být dokonalá, jen upřímná.",
];

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Služby"
        title="Výživa, trénink, masáže."
        lead="Tři pilíře, jeden plán — začít můžeš jedním, nebo je spojit do jednoho celku."
      >
        <InlineBookingCta>Domluvit úvodní setkání</InlineBookingCta>
        <SiteButton href="/cenik" variant="ghost">
          Ceník
        </SiteButton>
      </PageHero>

      <Section>
        <ServicesList
          services={SERVICES_CONTENT.map((service) => ({
            ...service,
            icon: <service.icon className="size-5" strokeWidth={1.5} />,
          }))}
        />
      </Section>

      <Section eyebrow="Vzájemná dohoda" title="Co čekat ode mě, co čekám od tebe.">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-16">
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">Ode mě</h3>
            <FeatureList items={FROM_ME} className="text-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">Od tebe</h3>
            <FeatureList items={FROM_YOU} className="text-sm" />
          </div>
        </div>
      </Section>

    </>
  );
}
