import type { Metadata } from "next";
import Image from "next/image";
import { Compass, HeartPulse, Route } from "lucide-react";

import { CtaBanner, FeatureList, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "O mně",
  description:
    "Jsem Martin Pavlovský — výživový poradce, kondiční trenér a masér. Věda, praxe, bez výmluv.",
};

// Stejný icon+title+description vzor jako homepage "Proof strip" — jen 3
// sloupce místo 4, jinak identická tmavá lišta (bg-foreground) pro
// vizuální konzistenci napříč webem.
const APPROACH = [
  {
    icon: Compass,
    title: "Nejdřív pochopit",
    description: "Než něco naplánuju, chci vědět, co přesně potřebuješ.",
  },
  {
    icon: HeartPulse,
    title: "Věda, ne dojmy",
    description: "Postupy s oporou ve výzkumu i praxi, ne trendy z internetu.",
  },
  {
    icon: Route,
    title: "Dlouhá hra",
    description: "Budujeme návyky, které vydrží roky, ne rychlé výsledky na měsíc.",
  },
];

// Stejná fakta jako v JOURNEY níž (nic nevynecháno — i Kineziotaping, co se
// do jedné řádky snadno ztratí), jen seskupené po kategoriích do čtyř
// fajfek místo osmi jednotlivých položek.
const ACHIEVEMENTS = [
  "Bakalářský titul – Regenerace a výživa",
  "Magisterský titul – Aplikovaná kineziologie a kondiční trénink",
  "Kurzy – výživa při diabetu mellitu I. a II. typu, výživa v prevenci kardiovaskulárních onemocnění, klasické a sportovní masáže, kondiční trénink ve volejbale, kineziotaping (basic & performance)",
  "Praxe – specialista v nutriční poradně Nutriadapt, trenér volejbalu pro BeachAcademy Viktoria a BeachPunk, profesionální volejbalista, výživový poradce, kondiční trenér a masér na volné noze přes 6 let",
];

// Same facts as before (nothing dropped — every degree, kurz and pozice
// je pořád tady), přeskupené z 3 souběžných sloupců do jedné chronologické
// cesty. Řazeno tak, jak to na sebe reálně navazovalo: škola → certifikace
// prohlubující konkrétní obory → praxe, kde se to všechno používá.
const JOURNEY = [
  {
    title: "Vzdělání",
    body: "Fakulta sportovních studií — Bc. v oboru Regenerace a výživa, Mgr. v Aplikované kineziologii a kondičním tréninku.",
  },
  {
    title: "Kurzy a certifikace",
    body: "Výživa při diabetu mellitu I. a II. typu, výživa v prevenci kardiovaskulárních onemocnění, klasické a sportovní masáže, kondiční trénink ve volejbale, kineziotaping (basic & performance).",
  },
  {
    title: "Praxe",
    body: "Profesionální volejbalista, pak trenér volejbalu (děti i dospělí) v BeachAcademy Viktoria a BeachPunk, specialista v nutriční poradně Nutriadapt — a přes 6 let vlastní praxe na volné noze: výživa, kondiční trénink, masáže.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Vlastní hero jen pro tuhle stránku (ne sdílený PageHero) — kulaté
          foto zarovnané doprava na stejný řádek jako text, ostatní stránky
          na PageHero zůstávají beze změny. */}
      <section className="border-b border-border/60">
        <div className="mx-auto w-full max-w-5xl px-6 pt-14 pb-14 sm:pt-20 sm:pb-16">
          <div className="flex flex-wrap items-center justify-between gap-8">
            <div className="flex max-w-2xl flex-col gap-5">
              <Eyebrow>O mně</Eyebrow>
              <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">
                Kdo za tím stojí.
              </h1>
              <p className="text-lg text-muted-foreground text-pretty">
                Jsem Martin Pavlovský — výživový poradce, kondiční trenér a masér.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <SiteButton href="/rezervace">Domluvit úvodní setkání</SiteButton>
              </div>
            </div>
            <div className="relative size-44 shrink-0 overflow-hidden rounded-full ring-1 ring-foreground/10 sm:size-64">
              <Image
                src="/me.jpeg"
                alt="Martin Pavlovský"
                fill
                sizes="256px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <Section>
        <div className="grid gap-10 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h3 className="font-medium">O mně</h3>
            <div className="flex flex-col gap-4 text-sm text-muted-foreground text-pretty">
              <p>
                Jsem Martin Pavlovský – výživový poradce, kondiční trenér a
                masér. Vystudoval jsem Fakultu sportovních studií a za 6 let
                praxe jsem viděl, co s lidmi dělají polopravdy, extrémy a
                zázračné pilulky.
              </p>
              <p>
                Nezačal jsem proto, abych prodával suplementy nebo budoval
                osobní značku. Začal jsem proto, že upřímný přístup založený
                na vědě a praxi v tomhle oboru chybí.
              </p>
              <p>
                Ode mě dostaneš vědu, praxi a přímé jednání. Bez výmluv — na obou
                stranách.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="font-medium">Ve zkratce</h3>
            <FeatureList items={ACHIEVEMENTS} className="text-sm" />
          </div>
        </div>
      </Section>

      {/* Tmavý pruh, stejný vzor jako homepage "Proof strip" — přístup
          zaslouží víc váhy než jen další fajfky, tohle ho odliší. */}
      <section className="bg-foreground text-background">
        <div className="mx-auto grid w-full max-w-5xl gap-12 px-6 py-12 sm:grid-cols-3 sm:py-16">
          {APPROACH.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex flex-col gap-2">
              <Icon className="size-5 shrink-0 text-background/70" strokeWidth={1.5} />
              <h3 className="font-medium text-background">{title}</h3>
              <p className="text-sm text-background/70 text-pretty">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Section eyebrow="Kvalifikace" title="Odkud to všechno znám.">
        {/* Stejný vertikální timeline vzor jako na Jak to probíhá — marker
            sloupec je vlastní flex-col (kolečko + spojnice jako flex-1
            výplň), takže délka čáry vždycky odpovídá reálné výšce řádku. */}
        <ol className="flex max-w-2xl flex-col">
          {JOURNEY.map((step, i) => {
            const isLast = i === JOURNEY.length - 1;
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

      <CtaBanner secondaryLabel="Podívat se na služby" secondaryHref="/sluzby" />
    </>
  );
}
