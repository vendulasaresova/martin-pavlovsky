import { GiftVoucherBuySheet } from "@/components/site/gift-voucher-buy-sheet";
import { OfferCard } from "@/design-system/organisms/offer-card";
import type { VoucherService } from "@/lib/db/queries/gift-vouchers";
import { formatPrice } from "@/lib/price";

// The tiles on /poukaz: one per category (Výživa, Trénink, Masáže), like
// the service pages. The tile's button opens the purchase with that
// category's services to pick from, each with its own short description.
// Room for photos of the vouchers comes later.
type Tile = {
  key: string;
  name: string;
  description: string;
  services: { slug: string; description: string }[];
};

const TILES: Tile[] = [
  {
    key: "vyziva",
    name: "Výživa",
    description: "Plán na míru nebo konzultace. Vždy s InBody měřením, ať je jasné, odkud se startuje.",
    services: [
      {
        slug: "nutricni-plan",
        description: "Plán na míru podle cíle, měření a návyků. V ceně je úvodní konzultace s InBody měřením.",
      },
      {
        slug: "nutricni-plan-s-omezenim",
        description: "Když má obdarovaný ve stravě nějaké omezení. V ceně je úvodní konzultace s InBody měřením.",
      },
      {
        slug: "kontrolni-konzultace",
        description: "Konzultace k výživě podle toho, co obdarovaný řeší. InBody měření v ceně.",
      },
    ],
  },
  {
    key: "trenink",
    name: "Trénink",
    description: "Osobní trénink 1:1, nebo plán, podle kterého se dá cvičit samostatně.",
    services: [
      {
        slug: "osobni-trenink",
        description: "Trénink 1:1 v BlackField gym na náměstí SNP, zhruba 75 minut. Od začátečníků po pokročilé.",
      },
      {
        slug: "trenink-plan",
        description: "Rozpis tréninků do posilovny i na doma. V ceně je úvodní konzultace s InBody měřením.",
      },
    ],
  },
  {
    key: "masaz",
    name: "Masáže",
    description: "Klasická, nebo sportovní, podle toho, co tělo zrovna potřebuje. Centrum Cesta integrity v Jundrově.",
    services: [
      { slug: "masaz-30", description: "Na jednu konkrétní partii, třeba šíji nebo bedra." },
      { slug: "masaz-60", description: "Dost času na záda, šíji i nohy." },
      { slug: "masaz-90", description: "Celé tělo, nebo víc času na hlubší práci." },
    ],
  },
];

export function GiftVoucherOffers({ services }: { services: VoucherService[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {TILES.map((tile) => {
        const options = tile.services.flatMap(({ slug, description }) => {
          const service = services.find((s) => s.slug === slug);
          return service
            ? [{ id: service.id, name: service.name, priceCents: service.voucherPriceCents, description }]
            : [];
        });
        if (options.length === 0) return null;
        const cheapest = Math.min(...options.map((o) => o.priceCents));
        return (
          <OfferCard
            key={tile.key}
            name={tile.name}
            description={tile.description}
            variants={options.map((o) => ({ label: o.name, price: formatPrice(o.priceCents) }))}
            price={`od ${formatPrice(cheapest)}`}
            action={(button) => (
              <GiftVoucherBuySheet
                services={options}
                title={`Poukaz: ${tile.name}`}
                trigger="Koupit poukaz"
                triggerVariant={button.variant}
              />
            )}
          />
        );
      })}
    </div>
  );
}
