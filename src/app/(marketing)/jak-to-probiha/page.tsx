import type { Metadata } from "next";

import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";

export const metadata: Metadata = {
  title: "Jak to probíhá",
  description:
    "Průběh spolupráce v pěti krocích: od nezávazné konzultace po pravidelná sezení.",
};

const STEPS = [
  {
    title: "Dotazník a konzultace",
    body: "Předem vyplníš podrobný dotazník — na konzultaci pak jdeme rovnou k věci. Potkáme se online přes Google Meet, nebo osobně po domluvě.",
  },
  {
    title: "Vstupní zhodnocení",
    body: "Cíle, výchozí stav, omezení a tvůj reálný týden. U výživy k tomu měření složení těla na InBody.",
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

const FROM_ME = [
  "Odpovím do 24 hodin v pracovní dny.",
  "Řeknu ti rovnou, když něco nedává smysl.",
  "Plán dostaneš písemně a zůstává ti.",
];

const FROM_YOU = [
  "Upřímné informace o zdraví a návycích.",
  "Zrušení aspoň 24 hodin předem.",
  "Snaha držet plán mezi sezeními.",
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="Jak to probíhá"
        title="Pět kroků, žádná překvapení."
        lead="Žádný závazek na půl roku dopředu. Začneme konzultací a pokračujeme, jen když to sedne oběma."
      >
        <SiteButton href="/rezervace">Domluvit konzultaci</SiteButton>
      </PageHero>

      <Section eyebrow="Průběh spolupráce" title="Od první zprávy k pravidelným sezením.">
        <ol className="divide-y divide-border/60 border-y border-border/60">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-5 py-5">
              <span className="text-sm font-medium text-wine tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-medium">{step.title}</h3>
                <p className="text-sm text-muted-foreground text-pretty">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section eyebrow="Vzájemná dohoda" title="Co čekat ode mě, co čekám od tebe.">
        <div className="grid gap-8 sm:grid-cols-2">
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

      <Section eyebrow="První konzultace" title="Nezávazná a zdarma.">
        <p className="max-w-xl text-muted-foreground text-pretty">
          30–45 minut, osobně v Brně nebo online. Nic si nepřipravuješ. Na
          konci víš, jestli a jak dál — bez tlaku na místě.
        </p>
        <SiteButton href="/rezervace" className="mt-6">
          Vybrat termín
        </SiteButton>
      </Section>

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />
    </>
  );
}
