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
    unit: "/ trénink 60 min",
    description: "Osobní vedený trénink 1:1.",
    includes: [
      "Úvodní konzultace: cíle, výchozí stav, omezení",
      "Tréninkový plán do posilovny i domů",
      "Práce na technice a úpravy podle postupu",
    ],
    highlight: true,
  },
  {
    name: "Výživa",
    price: "1 900 Kč",
    unit: "jednorázově",
    description: "Plán na míru, který si spolu nastavíme.",
    includes: [
      "Konzultace online přes Google Meet, osobně po domluvě",
      "Plán jako sada pravidel, ne jídelníček na den",
      "Zůstává ti napořád, průběžné úpravy v konzultacích",
    ],
  },
  {
    name: "Masáž",
    price: "900 Kč",
    unit: "/ 60 min · 1 250 Kč / 90 min",
    description: "Sportovní a regenerační.",
    includes: [
      "Cílená práce podle toho, co tělo potřebuje",
      "Prostředí je vybavené, nic s sebou",
      "Nemusíš být klient tréninku",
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
        <SiteButton href="/rezervace">Domluvit konzultaci</SiteButton>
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
                  href="/rezervace"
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
          Ceny jsou orientační. Konkrétní nabídku dostaneš po vstupní
          konzultaci.
        </p>
      </Section>

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />
    </>
  );
}
