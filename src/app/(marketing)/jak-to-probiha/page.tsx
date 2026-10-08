import type { Metadata } from "next";

import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Jak to probíhá",
  description:
    "Průběh spolupráce v několika krocích: od nezávazného úvodního setkání po pravidelná sezení.",
};

const STEPS: { title: string; body: string; tag?: string }[] = [
  {
    title: "Úvodní setkání",
    body: "Projdeme, co řešíš, a ukážu ti, jak by mohla vypadat další spolupráce.",
    tag: "Volitelné a zdarma",
  },
  {
    title: "Anamnéza",
    body: "U výživy nejdřív podrobná anamnéza, ať vstupní konzultace jde rovnou k věci.",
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
    body: "Držíš se plánu. Osobní setkání si přidáš, když budeš chtít. Kontakt udržujeme i mezi sezeními.",
  },
  {
    title: "Vyhodnocení",
    body: "Pravidelně zhodnotíme, co funguje, a podle toho upravíme směr. U výživy znovu změříme InBody.",
  },
];

const FROM_ME = [
  "Odpovím do 24 hodin v pracovní dny. Nebudeš čekat na zprávu celý týden.",
  "Řeknu ti na rovinu, když něco nedává smysl, i kdyby to znamenalo míň sezení.",
  "Plán dostaneš v aplikaci. Můžeš se k němu kdykoliv vrátit, i po skončení spolupráce. A klidně si ho vytisknout.",
];

const FROM_YOU = [
  "Upřímné informace o zdraví, návycích a tom, co doopravdy jíš a jak trénuješ.",
  "Zrušení setkání aspoň 24 hodin předem, ať ten čas můžu nabídnout někomu jinému.",
  "Držet se toho, na čem se domluvíme. Nemusí to být dokonalé, jen upřímné.",
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="Jak to probíhá"
        title="Několik kroků, žádná překvapení."
        lead="Žádný závazek na rok dopředu. Začneme úvodním setkáním a pokračujeme, jen když to sedne oběma."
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
                    {i}
                  </span>
                  {!isLast && <span className="mt-1 w-px flex-1 bg-border" />}
                </div>
                <div className={cn("flex flex-col gap-1.5", !isLast && "pb-10")}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium">{step.title}</h3>
                    {step.tag && (
                      <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                        {step.tag}
                      </span>
                    )}
                  </div>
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
