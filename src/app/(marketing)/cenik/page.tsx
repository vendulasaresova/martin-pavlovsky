import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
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
import { getServiceContent } from "@/lib/services-content";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ceník výživy, tréninku a masáží",
  description:
    "Ceny výživového poradenství, kondičního tréninku a masáží v Brně bez skrytých poplatků. Úvodní setkání zdarma.",
  alternates: { canonical: "/cenik" },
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
    includes: getServiceContent("trenink")?.highlights ?? [],
    highlight: true,
  },
  {
    name: "Výživa",
    ...SERVICE_PRICING.vyziva,
    description: "Plán na míru, který si spolu nastavíme.",
    includes: getServiceContent("vyziva")?.highlights ?? [],
  },
  {
    name: "Masáž",
    ...SERVICE_PRICING.masaz,
    description: "Sportovní a regenerační.",
    includes: getServiceContent("masaz")?.highlights ?? [],
  },
];

// Complete price list, below the short overview. Masáž is 60 / 90 min, as
// confirmed — the same durations as SERVICE_PRICING's masaz unit.
type PriceEntry =
  | { group: string }
  | { name: string; price: string; description: string };

const FULL_PRICE_LIST: PriceEntry[] = [
  { name: "Úvodní setkání", price: "zdarma", description: "15–20 min, online nebo osobně" },
  { name: "Vstupní konzultace", price: "800 Kč", description: "Anamnéza + InBody + 45 min online analýza" },
  { name: "Kontrolní konzultace", price: "500 Kč", description: "30 min online + InBody měření" },
  { name: "Nutriční plán", price: "2 990 Kč", description: "Plán na míru podle tvého cíle a běžného dne" },
  { name: "Nutriční plán s výživovým omezením", price: "3 490 Kč", description: "Plán pro specifická omezení, například alergie nebo intolerance. Cena po domluvě." },
  { name: "Analýza doplňků stravy", price: "500 Kč", description: "Analýza toho, co dává a nedává smysl v tvém případě suplementovat" },
  { name: "Tréninkový plán", price: "1 990 Kč", description: "Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Úvodní konzultace v ceně." },
  { name: "Osobní trénink", price: "800 Kč", description: "70 minut společně v gymu" },
  { group: "Měření a regenerace" },
  { name: "InBody měření", price: "300 Kč", description: "Přesná analýza tělesného složení" },
  { name: "Masáž 30 minut", price: "500 Kč", description: "Sportovní nebo relaxační masáž" },
  { name: "Masáž 60 minut", price: "900 Kč", description: "Sportovní nebo relaxační masáž" },
  { name: "Masáž 90 minut", price: "1 200 Kč", description: "Sportovní nebo relaxační masáž" },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Ceník"
        title="Ceny na rovinu."
        lead="Žádné vstupní poplatky, žádné automatické prodlužování. Úvodní seznamovací hovor je vždy zdarma."
      >
        <InlineBookingCta>Domluvit úvodní setkání</InlineBookingCta>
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
                <InlineBookingCta
                  variant={plan.highlight ? "primary" : "outline"}
                  className="mt-auto"
                >
                  Domluvit úvodní setkání
                </InlineBookingCta>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Ceny jsou orientační. Konkrétní nabídku dostaneš po vstupní
          konzultaci.
        </p>
      </Section>

      <Section eyebrow="Přehled" title="Všechny ceny na jednom místě.">

        <ul className="divide-y divide-border/60">
          {FULL_PRICE_LIST.map((entry) =>
            "group" in entry ? (
              <li key={entry.group} className="pt-8 pb-2">
                <span className="text-sm font-medium text-muted-foreground">
                  {entry.group}
                </span>
              </li>
            ) : (
              <li
                key={entry.name}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium">{entry.name}</span>
                  <span className="text-sm text-muted-foreground text-pretty">
                    {entry.description}
                  </span>
                </div>
                <span className="text-sm font-medium text-foreground">
                  {entry.price}
                </span>
              </li>
            )
          )}
        </ul>
      </Section>

      <Section bordered={false} className="bg-muted/40">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex max-w-md flex-col gap-2">
            <h2 className="text-xl font-medium tracking-tight">
              Hledáš dárek?
            </h2>
            <p className="text-sm text-muted-foreground text-pretty">
              Dárkový poukaz na trénink, nutriční plán nebo masáž. Vyber
              částku nebo konkrétní službu.
            </p>
          </div>
          <SiteButton href="/poukazky">Dárkový poukaz</SiteButton>
        </div>
      </Section>

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />
    </>
  );
}
