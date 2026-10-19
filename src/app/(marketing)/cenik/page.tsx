import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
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
    // Own list, not the service's highlights: those also describe the
    // separate 1 990 Kč tréninkový plán, which this 800 Kč price doesn't buy.
    includes: [
      "75 minut 1:1 v BlackField gym na náměstí SNP",
      "Tréninky na sebe navazují. Každý vychází z plánu postaveného na tvém cíli, žádné náhodné cvičení",
      "Hlídám techniku, abys cvičil bezpečně a věděl, co děláš",
    ],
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
    description: "Klasická a sportovní.",
    includes: getServiceContent("masaz")?.highlights ?? [],
  },
];

// Complete price list, below the short overview. Masáž is 60 / 90 min, as
// confirmed — the same durations as SERVICE_PRICING's masaz unit.
type PriceEntry =
  | { group: string }
  | { name: string; price: string; description: string };

const FULL_PRICE_LIST: PriceEntry[] = [
  { name: "Úvodní setkání", price: "zdarma", description: "Cca 15 min, online" },
  { name: "Vstupní konzultace", price: "800 Kč", description: "Anamnéza, InBody měření v ceně a 45 min konzultace online nebo osobně" },
  { name: "Kontrolní konzultace", price: "500 Kč", description: "InBody měření v ceně a 30 min konzultace online nebo osobně" },
  { name: "Nutriční plán", price: "2 990 Kč", description: "Plán na míru podle tvého cíle a běžného dne" },
  { name: "Nutriční plán s výživovým omezením", price: "3 490 Kč", description: "Plán pro specifická omezení, například laktózovou intoleranci, bezlepkovou stravu nebo veganství" },
  { name: "Analýza doplňků stravy", price: "500 Kč", description: "Analýza toho, co dává a nedává smysl v tvém případě suplementovat" },
  { name: "Tréninkový plán", price: "1 990 Kč", description: "Plán na doma nebo do posilovny se specifickým cílem a zaměřením. Vstupní konzultace v ceně." },
  { name: "Osobní trénink", price: "700 Kč", description: "75 minut společně v gymu" },
  { group: "Balíčky" },
  { name: "5 tréninků", price: "3 325 Kč", description: "665 Kč za trénink, ušetříš 5 %. Platnost 2 měsíce" },
  { name: "10 tréninků", price: "6 300 Kč", description: "630 Kč za trénink, ušetříš 10 %. Platnost 4 měsíce" },
  { name: "3 kontrolní konzultace", price: "1 400 Kč", description: "Cca 467 Kč za konzultaci, ušetříš 7 %. Platnost 3 měsíce" },
  { name: "5 kontrolních konzultací", price: "2 250 Kč", description: "450 Kč za konzultaci, ušetříš 10 %. Platnost 6 měsíců" },
  { name: "10 kontrolních konzultací", price: "4 250 Kč", description: "425 Kč za konzultaci, ušetříš 15 %. Platnost 1 rok" },
  { name: "Balíček Výživa", price: "5 490 Kč", description: "Vstupní konzultace, nutriční plán na míru a 5 kontrolních konzultací, zhruba 3,5 měsíce spolupráce. Ušetříš 800 Kč. Platnost 6 měsíců" },
  { name: "Balíček Výživa s omezením", price: "5 990 Kč", description: "Stejný balíček s plánem pro výživové omezení, například veganství, bezlepkovou stravu nebo laktózovou intoleranci. Ušetříš 800 Kč. Platnost 6 měsíců" },
  { group: "Masáže" },
  { name: "Masáž 30 minut", price: "500 Kč", description: "Klasická a sportovní masáž" },
  { name: "Masáž 60 minut", price: "900 Kč", description: "Klasická a sportovní masáž" },
  { name: "Masáž 90 minut", price: "1 200 Kč", description: "Klasická a sportovní masáž" },
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Ceník"
        title="Ceny na rovinu."
        lead="Žádné vstupní poplatky, žádné automatické prodlužování. Úvodní setkání je vždy zdarma."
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
                <CardTitle>{plan.name}</CardTitle>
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

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />
    </>
  );
}
