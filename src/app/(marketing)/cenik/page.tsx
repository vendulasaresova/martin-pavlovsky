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
import { getServicePackages, type ServicePackage } from "@/lib/db/queries/services";
import { SERVICE_PRICING } from "@/lib/constants";
import { formatValidityPeriod } from "@/lib/packages";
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

function formatKc(cents: number) {
  return `${(cents / 100).toLocaleString("cs-CZ")} Kč`;
}

function czechPlural(n: number, forms: [string, string, string]) {
  if (n === 1) return forms[0];
  if (n >= 2 && n <= 4) return forms[1];
  return forms[2];
}

// How a balíček's size and its "X Kč za jednotku" line read in Czech differ
// per service ("5 tréninků" vs. "3 kontrolní konzultace") — service_packages
// (0088 migration) only stores the numbers, not the grammar, so this is
// where that gets spelled out. A service with packages this doesn't know
// about falls back to a plain, always-correct "N× {service name}".
const PACKAGE_UNIT_NOUN: Record<string, [string, string, string]> = {
  "osobni-trenink": ["trénink", "tréninky", "tréninků"],
  "kontrolni-konzultace": ["konzultace", "konzultace", "konzultací"],
};
const PACKAGE_UNIT_SINGULAR: Record<string, string> = {
  "osobni-trenink": "trénink",
  "kontrolni-konzultace": "konzultaci",
};

function packageEntry(pkg: ServicePackage): PriceEntry {
  const nounForms = PACKAGE_UNIT_NOUN[pkg.serviceSlug];
  const name = nounForms
    ? `${pkg.units} ${czechPlural(pkg.units, nounForms)}`
    : `${pkg.serviceName} · balíček ${pkg.units}×`;

  const perUnitExactCents = pkg.priceCents / pkg.units;
  const perUnitKc = Math.round(perUnitExactCents / 100);
  // "Cca" only when the discounted price doesn't split into whole crowns
  // per session — true for every package today except the 3×
  // konzultace one, but computed rather than hardcoded so a future
  // admin-edited price stays honest either way.
  const isExactPerUnit = pkg.priceCents % (pkg.units * 100) === 0;
  const savingsPercent = Math.round(
    (1 - pkg.priceCents / (pkg.serviceBasePriceCents * pkg.units)) * 100
  );
  const unitNoun = PACKAGE_UNIT_SINGULAR[pkg.serviceSlug];
  const perUnitText = unitNoun
    ? `${isExactPerUnit ? "" : "Cca "}${perUnitKc.toLocaleString("cs-CZ")} Kč za ${unitNoun}, ušetříš ${savingsPercent} %. `
    : "";

  return {
    name,
    price: formatKc(pkg.priceCents),
    description: `${perUnitText}Platnost ${formatValidityPeriod(pkg.validMonths)}`,
  };
}

// "Balíček Výživa" (bundledPlanServiceTypeId set, 0097 migration) — full
// price is the plán's own price plus units × the konzultace's own price,
// not serviceBasePriceCents × units like a regular package above (this one
// combines two different services' prices, not N of the same one).
function planBundleEntry(pkg: ServicePackage, label: string): PriceEntry {
  const fullPriceCents = pkg.bundledPlanBasePriceCents! + pkg.serviceBasePriceCents * pkg.units;
  const savedCents = fullPriceCents - pkg.priceCents;
  return {
    name: label,
    price: formatKc(pkg.priceCents),
    description: `Úvodní konzultace, nutriční plán na míru a ${pkg.units - 1} dalších konzultací. Ušetříš ${formatKc(savedCents)}. Platnost ${formatValidityPeriod(pkg.validMonths)}`,
  };
}

export default async function PricingPage() {
  const packages = await getServicePackages().catch((error) => {
    console.error("getServicePackages failed:", error);
    return [];
  });
  const packageEntries = packages
    .filter((pkg) => !pkg.bundledPlanServiceTypeId)
    .slice()
    .sort((a, b) => a.serviceName.localeCompare(b.serviceName, "cs") || a.units - b.units)
    .map(packageEntry);

  const bundlePackage = packages.find((pkg) => pkg.bundledPlanServiceName === "Nutriční plán");
  const bundlePackageOmezeni = packages.find(
    (pkg) => pkg.bundledPlanServiceName === "Nutriční plán s výživovým omezením"
  );

  const fullPriceList: PriceEntry[] = [
    { name: "Úvodní setkání", price: "zdarma", description: "Cca 15 min, online" },
    { name: "Konzultace", price: "500 Kč", description: "Anamnéza a InBody měření v ceně, 30 min online nebo osobně. První konzultace nastaví směr, další ho průběžně ladí." },
    { name: "Nutriční plán", price: "2 990 Kč", description: "Plán na míru podle tvého cíle a běžného dne" },
    { name: "Nutriční plán s výživovým omezením", price: "3 490 Kč", description: "Plán pro specifická omezení, například laktózovou intoleranci, bezlepkovou stravu nebo veganství" },
    { name: "Tréninkový plán", price: "1 990 Kč", description: "Plán na doma nebo do posilovny se specifickým cílem a zaměřením. + konzultace 500 Kč, stejně jako u nutričního plánu." },
    { name: "Osobní trénink", price: "700 Kč", description: "75 minut společně v gymu" },
    { group: "Balíčky" },
    ...packageEntries,
    ...(bundlePackage ? [planBundleEntry(bundlePackage, "Balíček Výživa")] : []),
    ...(bundlePackageOmezeni
      ? [planBundleEntry(bundlePackageOmezeni, "Balíček Výživa s omezením")]
      : []),
    { group: "Masáže" },
    { name: "Masáž 30 minut", price: "500 Kč", description: "Klasická a sportovní masáž" },
    { name: "Masáž 60 minut", price: "900 Kč", description: "Klasická a sportovní masáž" },
    { name: "Masáž 90 minut", price: "1 200 Kč", description: "Klasická a sportovní masáž" },
  ];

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
          {fullPriceList.map((entry) =>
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
