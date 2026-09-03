import type { Metadata } from "next";

import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ceník",
  description:
    "Ceny za trénink, výživu a masáž bez skrytých poplatků. Vstupní konzultace zdarma.",
};

type Plan = {
  name: string;
  price: string;
  unit: string;
  description: string;
  includes: string[];
  highlight?: boolean;
};

const PLANS: Plan[] = [
  {
    name: "Trénink",
    price: "800 Kč",
    unit: "/ sezení 60 min",
    description: "Vedený trénink 1:1.",
    includes: [
      "Vstupní zhodnocení a plán do bloků",
      "Korekce techniky na sezení",
      "Úpravy plánu mezi sezeními",
    ],
    highlight: true,
  },
  {
    name: "Výživa",
    price: "1 900 Kč",
    unit: "/ měsíc",
    description: "Jídelníček a měsíční vedení.",
    includes: [
      "Plán s variantami a nákupním seznamem",
      "Měsíční konzultace a úpravy",
      "Zpráva mezi konzultacemi",
    ],
  },
  {
    name: "Masáž",
    price: "900 Kč",
    unit: "/ 60 min · 1 250 Kč / 90 min",
    description: "Sportovní a regenerační.",
    includes: [
      "Cílená práce na konkrétní partie",
      "Tipy na protažení domů",
      "Bez nutnosti být klient tréninku",
    ],
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Ceník"
        title="Ceny na rovinu."
        lead="Žádné vstupní poplatky, žádné automatické prodlužování. Vstupní konzultace je vždy zdarma."
      >
        <SiteButton href="/#kontakt">Domluvit konzultaci</SiteButton>
      </PageHero>

      <Section>
        <div className="grid gap-4 sm:grid-cols-3 sm:items-stretch">
          {PLANS.map((plan) => (
            <Card
              key={plan.name}
              className={cn("h-full", plan.highlight && "ring-2 ring-wine/30")}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{plan.name}</CardTitle>
                  {plan.highlight && (
                    <Badge variant="wine">Nejčastější</Badge>
                  )}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-5">
                <div className="flex flex-col">
                  <span className="text-3xl font-medium tracking-tight">
                    {plan.price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {plan.unit}
                  </span>
                </div>
                <FeatureList items={plan.includes} className="text-sm" />
                <SiteButton
                  href="/#kontakt"
                  variant={plan.highlight ? "primary" : "outline"}
                  className="mt-auto"
                >
                  Domluvit konzultaci
                </SiteButton>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Ceny jsou orientační a platí pro Brno. Konkrétní nabídku dostaneš po
          vstupní konzultaci.
        </p>
      </Section>

      <Section eyebrow="Zvýhodnění" title="Když chodíš pravidelně.">
        <FeatureList
          className="max-w-xl text-sm"
          items={[
            "Balíček 10 tréninků — 7 200 Kč místo 8 000 Kč (platnost 4 měsíce).",
            "Výživa při současném tréninku — 1 500 Kč místo 1 900 Kč měsíčně.",
            "Vstupní konzultace i úpravy plánu jsou vždy zdarma.",
          ]}
        />
        <p className="mt-6 max-w-xl text-sm text-muted-foreground text-pretty">
          Platba převodem na fakturu, jednorázově i měsíčně. Sezení zrušené méně
          než 24 hodin předem se počítá jako odchozené (nemoc řešíme individuálně).
        </p>
      </Section>

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />
    </>
  );
}
