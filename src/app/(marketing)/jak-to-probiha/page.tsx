import type { Metadata } from "next";

import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { cn } from "@/lib/utils";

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

const FROM_ME = [
  "Odpovím do 24 hodin v pracovní dny — žádné čekání na zprávu týden dopředu.",
  "Řeknu ti rovnou, když něco nedává smysl, i kdyby to znamenalo míň sezení, ne víc.",
  "Plán dostaneš písemně, ať se k němu můžeš kdykoliv vrátit, a zůstává ti i po skončení spolupráce.",
];

const FROM_YOU = [
  "Upřímné informace o zdraví, návycích a tom, co doopravdy jíš a jak trénuješ.",
  "Zrušení aspoň 24 hodin předem, ať ten čas můžu nabídnout někomu jinému.",
  "Snaha držet plán mezi sezeními — nemusí být dokonalá, jen upřímná.",
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="Jak to probíhá"
        title="Pět kroků, žádná překvapení."
        lead="Žádný závazek na půl roku dopředu. Začneme úvodním setkáním a pokračujeme, jen když to sedne oběma."
      >
        <SiteButton href="/rezervace">Domluvit úvodní setkání</SiteButton>
      </PageHero>

      <Section eyebrow="Průběh spolupráce" title="Od první zprávy k pravidelným sezením.">
        {/* Vertical timeline, not a flat divided list — the marker column is
            its own flex-col (circle + connector line as a flex-1 filler),
            so the line's length always matches that row's real height
            instead of needing an absolutely-positioned guess. */}
        <ol className="flex flex-col">
          {STEPS.map((step, i) => {
            const isLast = i === STEPS.length - 1;
            return (
              <li key={step.title} className="flex gap-5">
                <div className="flex flex-col items-center">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-wine text-sm font-medium text-wine-foreground tabular-nums">
                    {i + 1}
                  </span>
                  {!isLast && <span className="mt-1 w-px flex-1 bg-border" />}
                </div>
                <div className={cn("flex flex-col gap-1.5", !isLast && "pb-10")}>
                  <h3 className="font-medium">{step.title}</h3>
                  <p className="text-sm text-muted-foreground text-pretty">
                    {step.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </Section>

      <CtaBanner />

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
