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
import { SERVICE_PRICING } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ceník",
  description:
    "Ceny za trénink, výživu a masáž bez skrytých poplatků. Úvodní setkání zdarma.",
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
    ...SERVICE_PRICING.trenink,
    description: "Osobní vedený trénink 1:1.",
    includes: [
      "Úvodní konzultace: cíle, výchozí stav, omezení",
      "Tréninky na sebe navazují, ať je vidět posun.",
      "Pohlídám techniku a upravím cviky, když něco nesedí.",
    ],
    highlight: true,
  },
  {
    name: "Výživa",
    ...SERVICE_PRICING.vyziva,
    description: "Plán na míru, který si spolu nastavíme.",
    includes: [
      "Konzultace online přes Google Meet, osobně po domluvě",
      "Jídlo si skládáš podle chuti. Žádné počítání kalorií, žádné odříkání.",
      "Zůstává ti napořád, průběžné úpravy v konzultacích",
    ],
  },
  {
    name: "Masáž",
    ...SERVICE_PRICING.masaz,
    description: "Sportovní a regenerační.",
    includes: [
      "Zaměřím se na to, co tělo zrovna potřebuje.",
      "Plně vybavené centrum Cesta integrity. Nic si nemusíš brát s sebou.",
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
        lead="Žádné vstupní poplatky, žádné automatické prodlužování. Úvodní seznamovací hovor je vždy zdarma."
      >
        <SiteButton href="/rezervace">Domluvit úvodní setkání</SiteButton>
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
                  Domluvit úvodní setkání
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
