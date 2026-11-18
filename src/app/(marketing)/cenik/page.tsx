import type { Metadata } from "next";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { BookingCtaBanner } from "@/components/site/booking-cta-banner";
import { PageHero } from "@/design-system/layout/page-hero";
import { Section } from "@/design-system/layout/section";
import { PublicOrderSheet } from "@/components/site/public-order-sheet";
import {
  getBookableServices,
  getOrderableCatalog,
  getServicePackages,
  type ServicePackage,
} from "@/lib/db/queries/services";
import { SERVICE_PRICING } from "@/lib/constants";
import { formatValidityPeriod } from "@/lib/packages";
import { buildPublicOrderMap, orderGroupOptions, type OrderGroupId } from "@/lib/public-order-map";
import { getServiceContent } from "@/lib/services-content";
import { formatPrice } from "@/lib/price";
import { Price } from "@/design-system/atoms/price";
import { OfferCard } from "@/design-system/organisms/offer-card";

export const metadata: Metadata = {
  title: "Ceník výživy, tréninku a masáží",
  description:
    "Ceny výživového poradenství, kondičního tréninku a masáží v Brně bez skrytých poplatků. Úvodní setkání zdarma.",
  alternates: { canonical: "/cenik" },
};

type Plan = {
  name: string;
  // orderMap's own key for this card (buildPublicOrderMap, public-order-map.ts)
  // — the DB-matching service/bundle name, not necessarily this card's own
  // display `name` (e.g. "Trénink" card orders as "Osobní trénink").
  orderKey: string;
  // Ordered via a group (ORDER_GROUPS): the sheet lists all its services
  // with none preselected, so the client picks the length themselves.
  orderGroup?: OrderGroupId;
  price: string;
  unit: string;
  description: string;
  includes: string[];
  variants?: { label: string; price: string }[];
  highlight?: boolean;
};

// Static two (Trénink, Masáž); Výživa's card is built from the live
// Balíček Výživa price below instead — this is what Martin actually wants
// to sell most, so it gets the DB-driven card and the highlighted button,
// not a static "Nutriční plán" headline price.
const STATIC_PLANS: Plan[] = [
  {
    name: "Trénink",
    orderKey: "Osobní trénink",
    ...SERVICE_PRICING.trenink,
    description: "Osobní vedený trénink 1:1.",
    // Own list, not the service's highlights: those also describe the
    // separate 1 990 Kč tréninkový plán, which this 800 Kč price doesn't buy.
    includes: [
      "75 minut 1:1 v BlackField gym na náměstí SNP",
      "Tréninky na sebe navazují. Každý vychází z plánu postaveného na tvém cíli, žádné náhodné cvičení",
      "Hlídám techniku, abys cvičil bezpečně a věděl, co děláš",
    ],
  },
  {
    name: "Masáž",
    orderKey: "Masáž 30 minut",
    orderGroup: "masaz",
    ...SERVICE_PRICING.masaz,
    // Longer massages as variant rows, the same as on the service page,
    // instead of one long unit line under the price.
    unit: "/ 30 min",
    variants: [
      { label: "60 minut", price: "900 Kč" },
      { label: "90 minut", price: "1 200 Kč" },
    ],
    description: "Klasická a sportovní.",
    includes: getServiceContent("masaz")?.highlights ?? [],
  },
];

// Complete price list, below the short overview. Masáž is 60 / 90 min, as
// confirmed — the same durations as SERVICE_PRICING's masaz unit.
type PriceEntry =
  | { group: string }
  | { name: string; price: string; description: string };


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
    price: formatPrice(pkg.priceCents),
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
    price: formatPrice(pkg.priceCents),
    description: `Úvodní konzultace, nutriční plán na míru a ${pkg.units - 1} dalších konzultací. Ušetříš ${formatPrice(savedCents)}. Platnost ${formatValidityPeriod(pkg.validMonths)}`,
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

  const [bookable, orderable] = await Promise.all([
    getBookableServices().catch(() => []),
    getOrderableCatalog().catch(() => []),
  ]);
  const orderMap = buildPublicOrderMap(bookable, orderable, packages);

  // Same bullet list as the "Balíček Výživa" card on /sluzby/vyziva
  // (services-content.ts) — identical on purpose, not independently
  // written, so the two never drift apart.
  const bundleIncludes =
    getServiceContent("vyziva")
      ?.catalog?.find(
        (item): item is Extract<typeof item, { kind: "offer" }> =>
          item.kind === "offer" && item.name === "Balíček Výživa"
      )?.includes ?? [];

  const bundlePlan: Plan | null = bundlePackage
    ? {
        name: "Balíček Výživa",
        orderKey: "Balíček Výživa",
        price: formatPrice(bundlePackage.priceCents),
        unit: `Platnost ${formatValidityPeriod(bundlePackage.validMonths)}`,
        description: "Nejčastěji doporučuju, plán i dohled pohromadě.",
        includes: bundleIncludes,
        highlight: true,
      }
    : null;

  // Falls back to the plain "Výživa" static card (no live order button)
  // only if the bundle somehow isn't in service_packages yet — shouldn't
  // happen in practice, but a pricing page with a missing middle card
  // would be worse than one with a stale non-orderable price.
  const PLANS: Plan[] = [
    STATIC_PLANS[0],
    bundlePlan ?? {
      name: "Výživa",
      orderKey: "Nutriční plán",
      ...SERVICE_PRICING.vyziva,
      description: "Plán na míru, který si spolu nastavíme.",
      includes: getServiceContent("vyziva")?.highlights ?? [],
    },
    STATIC_PLANS[1],
  ];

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
          {PLANS.map((plan) => {
            const config = orderMap.get(plan.orderKey);
            const options = plan.orderGroup
              ? orderGroupOptions(plan.orderGroup, orderMap)
              : config
                ? [{ label: plan.name, config }]
                : [];
            return (
              <OfferCard
                key={plan.name}
                eyebrow={plan.highlight ? "Oblíbené" : undefined}
                name={plan.name}
                description={plan.description}
                includes={plan.includes}
                variants={plan.variants}
                price={plan.price}
                unit={plan.unit}
                className="h-full"
                cta={
                  options.length > 0 ? (
                    <PublicOrderSheet
                      trigger="Objednat"
                      title={plan.name}
                      options={options}
                      triggerVariant={plan.highlight ? "default" : "outline"}
                      triggerSize={plan.highlight ? "xl" : "sm"}
                    />
                  ) : (
                    <InlineBookingCta variant={plan.highlight ? "primary" : "outline"}>
                      Domluvit úvodní setkání
                    </InlineBookingCta>
                  )
                }
              />
            );
          })}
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
                <Price size="sm" className="text-foreground">{entry.price}</Price>
              </li>
            )
          )}
        </ul>
      </Section>

      <BookingCtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />
    </>
  );
}
