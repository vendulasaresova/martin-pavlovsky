import { existsSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Faq } from "@/components/site/faq";
import { ServiceOffers } from "@/components/site/service-offers";
import { JsonLd } from "@/components/site/json-ld";
import { PageHero, Section } from "@/components/site/page-section";
import { FAQ_CONTENT } from "@/lib/faq-content";
import {
  getBookableServices,
  getOrderableCatalog,
  getServicePackages,
  type ServicePackage,
} from "@/lib/db/queries/services";
import { buildPublicOrderMap } from "@/lib/public-order-map";
import {
  getServiceContent,
  SERVICES_CONTENT,
  type ServiceCatalogItem,
} from "@/lib/services-content";
import { serviceJsonLd } from "@/lib/structured-data";

function formatKc(cents: number) {
  return `${(cents / 100).toLocaleString("cs-CZ")} Kč`;
}

// The "Balíček Výživa" card's own price text (and its "S výživovým
// omezením" variant row) hardcoded a price in services-content.ts, same as
// /cenik's old text did — this makes it live instead, from the same
// admin-editable service_packages rows (0097 migration), so the headline
// number on this card can never drift from what clicking "Objednat"
// actually charges.
function withLiveBundlePrices(
  catalog: ServiceCatalogItem[],
  packages: ServicePackage[]
): ServiceCatalogItem[] {
  const bundlePrice = packages.find(
    (pkg) => pkg.bundledPlanServiceName === "Nutriční plán"
  )?.priceCents;
  const bundleOmezeniPrice = packages.find(
    (pkg) => pkg.bundledPlanServiceName === "Nutriční plán s výživovým omezením"
  )?.priceCents;

  return catalog.map((item) => {
    if (item.kind !== "offer" || item.name !== "Balíček Výživa") return item;
    return {
      ...item,
      price: bundlePrice != null ? formatKc(bundlePrice) : item.price,
      variants: item.variants?.map((variant) =>
        variant.label === "S výživovým omezením" && bundleOmezeniPrice != null
          ? { ...variant, price: formatKc(bundleOmezeniPrice) }
          : variant
      ),
    };
  });
}

export function generateStaticParams() {
  return SERVICES_CONTENT.map((service) => ({ id: service.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/sluzby/[id]">): Promise<Metadata> {
  const { id } = await params;
  const service = getServiceContent(id);
  if (!service) return {};

  return {
    title: service.seoTitle,
    description: service.seoDescription,
    alternates: { canonical: `/sluzby/${service.id}` },
  };
}

const OFFERS_TITLE: Record<string, string> = {
  vyziva: "Od jednoho plánu po celou spolupráci.",
  trenink: "Se mnou v gymu, nebo sám podle plánu.",
  masaz: "Tři délky, klasická, nebo sportovní.",
};

const FAQ_TITLE: Record<string, string> = {
  vyziva: "Otázky k výživě.",
  trenink: "Otázky k tréninku.",
  masaz: "Otázky k masáži.",
};

// Detail page for one service — same shape as /prednasky/[id] (photo + info
// panel, then a "what's included" section below): a photo-forward overview
// card on /sluzby isn't enough room for the full breakdown, and it gives
// each service a linkable URL instead of a tab that resets on reload.
// A signed-out visitor can now order most of what's on this page directly
// (Martin, 2026-10 — create_public_order, 0096 migration) instead of only
// ever being offered the free úvodní setkání; buildPublicOrderMap resolves
// each card/variant to what it actually is in the database. Anything with
// no match there (because it isn't really a separate purchasable thing, or
// the lookup failed) falls back to the old "Domluvit"/bookingHref link.
export default async function ServiceDetailPage({
  params,
}: PageProps<"/sluzby/[id]">) {
  const { id } = await params;
  const service = getServiceContent(id);
  if (!service) notFound();

  // The "Stáhnout ukázku" button only shows once the PDF actually exists in
  // public/ukazky/ — drop the file in and the button appears, no code change.
  // Checked at build time (generateStaticParams), where public/ is on disk.
  const sampleExists = (href?: string) =>
    !!href && existsSync(path.join(process.cwd(), "public", href));

  const faqItems = FAQ_CONTENT.filter((item) => item.services.includes(service.id));

  const [bookable, orderable, packages] = await Promise.all([
    getBookableServices().catch(() => []),
    getOrderableCatalog().catch(() => []),
    getServicePackages().catch(() => []),
  ]);
  const orderMap = buildPublicOrderMap(bookable, orderable, packages);

  const catalog = withLiveBundlePrices(
    (service.catalog ?? []).map((item) =>
      item.kind === "offer" && !sampleExists(item.sampleHref)
        ? { ...item, sampleHref: undefined }
        : item
    ),
    packages
  );

  return (
    <>
      <JsonLd data={serviceJsonLd(service)} />
      <PageHero eyebrow="Služba" title={service.name} lead={service.intro} />

      <Section
        eyebrow="Co nabízím"
        title={OFFERS_TITLE[service.id]}
        description={service.detailFormat ?? service.format}
      >
        <ServiceOffers
          catalog={catalog}
          bookingHref={service.bookingHref ?? "/rezervace"}
          ctaLabel={service.bookingHref ? "Objednat masáž" : "Domluvit úvodní setkání"}
          orderMap={orderMap}
        />
      </Section>

      <Section eyebrow="Časté dotazy" title={FAQ_TITLE[service.id]}>
        <Faq items={faqItems} />
      </Section>
    </>
  );
}
