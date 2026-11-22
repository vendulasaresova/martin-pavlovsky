import type { Metadata } from "next";

import { ServiceOffers } from "@/components/site/service-offers";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getBookableServices,
  getOrderableCatalog,
  getServicePackages,
} from "@/lib/db/queries/services";
import { buildPublicOrderMap } from "@/lib/public-order-map";
import { SERVICES_CONTENT, withLiveBundlePrices } from "@/lib/services-content";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// A client's own way to order more — the public /sluzby/[id] pages are the
// only place any of this existed before (Martin, 2026-11), and a signed-in
// client landing there would hit the same "who are you" form a stranger
// gets, then be offered client-zone access they already have. Same
// catalog, same ServiceOffers mosaic and PublicOrderSheet per category
// (vyziva/trenink/masaz), just with `prefill` set so the sheet already
// knows who's ordering and skips both of those.
export default async function ClientOrderPage() {
  const client = await getCurrentClient();
  const prefill = { name: client.name, email: client.email, phone: client.phone };

  const [bookable, orderable, packages] = await Promise.all([
    getBookableServices().catch(() => []),
    getOrderableCatalog().catch(() => []),
    getServicePackages().catch(() => []),
  ]);
  const orderMap = buildPublicOrderMap(bookable, orderable, packages);

  return (
    <PageContainer>
      <PageHeader title="Objednat" description="Cokoliv dalšího si můžeš rovnou objednat tady. Platí se stejně jako na webu, přes QR kód." />

      {SERVICES_CONTENT.filter((service) => service.id !== "kineziotejping").map((service) => {
        const catalog = withLiveBundlePrices(service.catalog ?? [], packages);
        if (catalog.length === 0) return null;
        return (
          <section key={service.id} className="flex flex-col gap-4">
            <h2 className="text-h2 text-foreground">
              {service.name}
            </h2>
            <ServiceOffers
              catalog={catalog}
              bookingHref="/client/terminy"
              ctaLabel="Domluvit termín"
              orderMap={orderMap}
              prefill={prefill}
            />
          </section>
        );
      })}
    </PageContainer>
  );
}
