import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";

import { HowItWorksDrawer } from "@/components/site/how-it-works-drawer";
import {
  PublicOrderSheet,
  type PublicOrderConfig,
  type PublicOrderOption,
} from "@/components/site/public-order-sheet";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import type { CollagePhoto, ServiceCatalogItem, ServiceOfferItem } from "@/lib/services-content";
import { cn } from "@/lib/utils";
import { TextLink } from "@/design-system/atoms/text-link";
import { Price } from "@/design-system/atoms/price";
import { Card } from "@/design-system/molecules/card";

// Extra price lines of an offer (packages, a variant): label left, price
// right, hairline-divided like the /cenik list, so a card can carry its
// variants instead of each becoming a card of its own. Plain text only —
// the card's "Objednat" button is its one clickable thing, and the variant
// is picked inside the order sheet (orderOptions below).
function Variants({ variants }: { variants: NonNullable<ServiceOfferItem["variants"]> }) {
  return (
    <ul className="divide-y divide-border/60 border-y border-border/60 text-sm">
      {variants.map((variant) => (
        <li key={variant.label} className="flex items-baseline justify-between gap-4 py-2">
          <span className="text-muted-foreground">{variant.label}</span>
          <Price className="shrink-0">{variant.price}</Price>
        </li>
      ))}
    </ul>
  );
}

// Everything a card can be ordered as, for the sheet's variant select: the
// card's own headline offer first (if orderable), then each orderable
// variant row, looked up in orderMap (buildPublicOrderMap) by name.
function orderOptions(
  offer: ServiceOfferItem,
  orderMap?: Map<string, PublicOrderConfig>
): PublicOrderOption[] {
  if (!orderMap) return [];
  const options: PublicOrderOption[] = [];
  const main = orderMap.get(offer.name);
  if (main) options.push({ label: offer.orderLabel ?? offer.name, config: main });
  for (const variant of offer.variants ?? []) {
    const config = orderMap.get(`${offer.name}::${variant.label}`);
    if (config) options.push({ label: variant.orderLabel ?? variant.label, config });
  }
  return options;
}

function OfferPrice({ offer, large = false }: { offer: ServiceOfferItem; large?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <Price size={large ? "2xl" : "lg"}>{offer.price}</Price>
      {offer.unit && <span className="text-sm text-muted-foreground">{offer.unit}</span>}
    </div>
  );
}

function PhotoFill({ photo, sizes }: { photo: CollagePhoto; sizes: string }) {
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      fill
      sizes={sizes}
      className="object-cover"
      style={photo.position ? { objectPosition: photo.position } : undefined}
    />
  );
}

// The service's main thing: wide, with its own photo beside the text — the
// same card-with-photo shape as the services accordion on the homepage.
function FeaturedOffer({
  offer,
  bookingHref,
  ctaLabel,
  orderMap,
  prefill,
}: {
  offer: ServiceOfferItem;
  bookingHref: string;
  ctaLabel: string;
  orderMap?: Map<string, PublicOrderConfig>;
  prefill?: { name: string; email: string; phone: string | null };
}) {
  const options = orderOptions(offer, orderMap);
  return (
    <Card
      className={cn(
        "grid gap-0 py-0 text-base sm:col-span-2",
        offer.tall && "lg:row-span-2",
        offer.photo && "lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]"
      )}
    >
      <div className="flex flex-col gap-5 p-6 lg:p-8">
        {/* The text keeps its own column, so the "Jak to probíhá" button
            never has the description running up underneath it. */}
        <div className="flex items-start justify-between gap-8">
          <div className="flex flex-col gap-2">
            <Eyebrow>Oblíbené</Eyebrow>
            <h3 className="text-h1 text-balance">{offer.name}</h3>
            <p className="text-muted-foreground text-pretty">{offer.description}</p>
          </div>
          {offer.howItWorks && (
            <HowItWorksDrawer
              name={offer.name}
              steps={offer.howItWorks}
              bookingHref={bookingHref}
              ctaLabel={ctaLabel}
              orderOptions={options}
              prefill={prefill}
            />
          )}
        </div>
        {offer.includes && (
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            {offer.includes.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                <span className="text-pretty">{item}</span>
              </li>
            ))}
          </ul>
        )}
        {/* Same order as the regular cards: variant rows first, then the
            price with the order button beside it. */}
        <div className="mt-auto flex flex-col gap-4 pt-2">
          {offer.variants && <Variants variants={offer.variants} />}
          <div className="flex items-end justify-between gap-3">
            <OfferPrice offer={offer} large />
            {options.length > 0 ? (
              <PublicOrderSheet
                trigger="Objednat"
                title={offer.name}
                options={options}
                triggerVariant="default"
                triggerSize="xl"
                triggerClassName="shrink-0"
                prefill={prefill}
              />
            ) : (
              <SiteButton href={bookingHref} className="shrink-0">
                {ctaLabel}
              </SiteButton>
            )}
          </div>
        </div>
      </div>
      {offer.photo && (
        <div className="relative min-h-64 bg-muted lg:min-h-full">
          <PhotoFill photo={offer.photo} sizes="(min-width: 1024px) 30vw, 100vw" />
        </div>
      )}
    </Card>
  );
}

function Offer({
  offer,
  bookingHref,
  ctaLabel,
  orderMap,
  prefill,
}: {
  offer: ServiceOfferItem;
  bookingHref: string;
  ctaLabel: string;
  orderMap?: Map<string, PublicOrderConfig>;
  prefill?: { name: string; email: string; phone: string | null };
}) {
  const options = orderOptions(offer, orderMap);
  return (
    <Card
      className={cn(
        "gap-4 p-6 text-base",
        offer.wide && "sm:col-span-2 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:p-8"
      )}
    >
      {offer.screenshot && (
        // The app as the client sees it: top of the screen, cropped to the
        // card, on the zone's own light background.
        <div className="relative -mx-2 -mt-2 h-52 overflow-hidden rounded-xl bg-background ring-1 ring-foreground/10">
          <Image
            src={offer.screenshot.src}
            alt={offer.screenshot.alt}
            fill
            sizes="(min-width: 1024px) 22rem, 90vw"
            className="object-cover object-top"
            style={
              offer.screenshot.position ? { objectPosition: offer.screenshot.position } : undefined
            }
          />
        </div>
      )}
      <div className="flex items-start justify-between gap-8">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-h2">{offer.name}</h3>
          <p className="text-sm text-muted-foreground text-pretty">{offer.description}</p>
        </div>
        {offer.howItWorks && (
          <HowItWorksDrawer
            name={offer.name}
            steps={offer.howItWorks}
            bookingHref={bookingHref}
            ctaLabel={ctaLabel}
            orderOptions={options}
            prefill={prefill}
          />
        )}
      </div>
      {offer.sampleHref && (
        <TextLink
          href={offer.sampleHref}
          variant="quiet"
          className="w-fit text-sm"
        >
          Ukázka plánu (PDF)
        </TextLink>
      )}
      <div
        className={cn(
          "mt-auto flex flex-col gap-4",
          offer.wide && "lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:self-center"
        )}
      >
        {offer.variants && (
          <Variants variants={offer.variants} />
        )}
        <div className="flex items-end justify-between gap-3">
          <OfferPrice offer={offer} />
          {options.length > 0 ? (
            <PublicOrderSheet
              trigger="Objednat"
              title={offer.name}
              options={options}
              prefill={prefill}
            />
          ) : (
            <Link
              href={bookingHref}
              className="group inline-flex shrink-0 items-center gap-1 text-base"
            >
              {/* The underline draws in from the left on hover, as thick as the letters. */}
              <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_0.09em] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-out group-hover:bg-[length:100%_0.09em] group-focus-visible:bg-[length:100%_0.09em]">
                Domluvit
              </span>
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}

// "Co nabízím" on /sluzby/[id]: everything the service offers as a mosaic
// in the site's own language (card surfaces, hairlines, the check
// list) — a wide featured card with a photo, smaller cards with the price
// at the bottom and a quiet "Domluvit" link, photo tiles in between.
export function ServiceOffers({
  catalog,
  bookingHref,
  ctaLabel,
  orderMap,
  prefill,
}: {
  catalog: ServiceCatalogItem[];
  bookingHref: string;
  ctaLabel: string;
  orderMap?: Map<string, PublicOrderConfig>;
  // A signed-in client ordering from /client/objednat — see
  // PublicOrderSheet's own prefill prop for what it does.
  prefill?: { name: string; email: string; phone: string | null };
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {catalog.map((item, i) => {
        if (item.kind === "photo") {
          return (
            <div
              key={item.photo.src}
              className={cn(
                "relative min-h-56 overflow-hidden rounded-2xl bg-muted",
                item.wide && "sm:col-span-2"
              )}
            >
              <PhotoFill
                photo={item.photo}
                sizes={
                  item.wide ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 30vw, 100vw"
                }
              />
            </div>
          );
        }
        return item.featured ? (
          <FeaturedOffer
            key={`${item.name}-${i}`}
            offer={item}
            bookingHref={bookingHref}
            ctaLabel={ctaLabel}
            orderMap={orderMap}
            prefill={prefill}
          />
        ) : (
          <Offer
            key={`${item.name}-${i}`}
            offer={item}
            bookingHref={bookingHref}
            ctaLabel={ctaLabel}
            orderMap={orderMap}
            prefill={prefill}
          />
        );
      })}
    </div>
  );
}
