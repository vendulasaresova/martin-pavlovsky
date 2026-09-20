import type { Metadata } from "next";
import Image from "next/image";
import { Compass, HeartPulse, Route } from "lucide-react";

import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";

export const metadata: Metadata = {
  title: "O mně",
  description:
    "Jsem Martin Pavlovský — výživový poradce, kondiční trenér a masér. Věda, praxe, bez výmluv.",
};

const APPROACH = [
  {
    icon: Compass,
    title: "Nejdřív pochopit",
    body: "Než něco naplánuju, chci vědět, jak žiješ a co tě bolí.",
  },
  {
    icon: HeartPulse,
    title: "Věda, ne dojmy",
    body: "Postupy, které mají oporu ve výzkumu i v praxi — ne trendy z internetu.",
  },
  {
    icon: Route,
    title: "Dlouhá hra",
    body: "Stavíme návyky, které vydrží roky, ne výsledky na měsíc.",
  },
];

const EDUCATION = [
  "Bc. — Regenerace a výživa",
  "Mgr. — Aplikovaná kineziologie a kondiční trénink",
  "Fakulta sportovních studií",
];

const COURSES = [
  "Výživa při diabetu mellitu I. a II. typu",
  "Výživa v prevenci kardiovaskulárních onemocnění",
  "Klasické a sportovní masáže",
  "Kondiční trénink ve volejbale",
  "Kineziotaping (basic & performance)",
];

const EXPERIENCE = [
  "Specialista v nutriční poradně Nutriadapt",
  "Trenér volejbalu (děti i dospělí) — BeachAcademy Viktoria, BeachPunk",
  "Profesionální volejbalista",
  "Na volné noze přes 6 let — výživa, kondiční trénink, masáže",
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="O mně"
        title="Kdo za tím stojí."
        lead="Jsem Martin Pavlovský — výživový poradce, kondiční trenér a masér."
      >
        <SiteButton href="/rezervace">Domluvit úvodní setkání</SiteButton>
      </PageHero>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:items-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-4xl ring-1 ring-foreground/10">
            <Image
              src="/me.jpeg"
              alt="Martin Pavlovský"
              fill
              sizes="(min-width: 1024px) 28vw, 90vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-4 text-muted-foreground text-pretty">
            <p>
              Jsem Martin Pavlovský – výživový poradce, kondiční trenér a
              masér. Vystudoval jsem Fakultu sportovních studií a za 6 let
              praxe jsem viděl, co s lidmi dělají polopravdy, extrémy a
              zázračné pilulky.
            </p>
            <p>
              Nezačal jsem proto, abych prodával suplementy nebo budoval osobní
              značku. Začal jsem proto, že upřímný přístup založený na vědě a
              praxi v tomhle oboru chybí.
            </p>
            <p className="font-medium text-foreground">
              Ode mě dostaneš vědu, praxi a přímé jednání. Bez výmluv — na obou
              stranách.
            </p>
          </div>
        </div>
      </Section>

      <Section eyebrow="Můj přístup" title="Tři věci, na kterých stavím.">
        <div className="grid gap-4 sm:grid-cols-3">
          {APPROACH.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col gap-3 rounded-2xl bg-card p-6 ring-1 ring-foreground/10"
              >
                <Icon className="size-6 text-foreground" strokeWidth={1.5} />
                <h3 className="font-medium">{item.title}</h3>
                <p className="text-sm text-muted-foreground text-pretty">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section eyebrow="Kvalifikace" title="Vzdělání, kurzy, praxe.">
        <div className="grid gap-8 sm:grid-cols-3">
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">Vzdělání</h3>
            <FeatureList items={EDUCATION} className="text-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">Kurzy</h3>
            <FeatureList items={COURSES} className="text-sm" />
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium">Praxe</h3>
            <FeatureList items={EXPERIENCE} className="text-sm" />
          </div>
        </div>
      </Section>

      <CtaBanner secondaryLabel="Podívat se na služby" secondaryHref="/sluzby" />
    </>
  );
}
