import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { HowItWorksDrawer } from "@/components/site/how-it-works-drawer";
import {
  PublicOrderSheet,
  type PublicOrderConfig,
  type PublicOrderOption,
} from "@/components/site/public-order-sheet";
import { SiteButton } from "@/components/site/site-button";
import type { CollagePhoto, ServiceCatalogItem, ServiceOfferItem } from "@/lib/services-content";
import { ORDER_GROUPS, orderGroupOptions } from "@/lib/public-order-map";
import { cn } from "@/lib/utils";
import { TextLink } from "@/design-system/atoms/text-link";
import { OfferCard } from "@/design-system/organisms/offer-card";

// Everything a card can be ordered as, for the sheet's variant select: the
// card's own headline offer first (if orderable), then each orderable
// variant row, looked up in orderMap (buildPublicOrderMap) by name.
function orderSetup(
  offer: ServiceOfferItem,
  orderMap?: Map<string, PublicOrderConfig>
): { options: PublicOrderOption[]; defaultOption?: number; title: string } {
  if (!orderMap) return { options: [], title: offer.name };
  // A grouped service (the massages): every sibling as a variant, this
  // card's own one preselected, the sheet named after the group.
  if (offer.orderGroup) {
    const options = orderGroupOptions(offer.orderGroup, orderMap);
    const own = options.findIndex((option) => option.label === offer.name);
    return {
      options,
      defaultOption: own === -1 ? undefined : own,
      title: ORDER_GROUPS[offer.orderGroup].title,
    };
  }
  const options: PublicOrderOption[] = [];
  const main = orderMap.get(offer.name);
  if (main) options.push({ label: offer.orderLabel ?? offer.name, config: main });
  for (const variant of offer.variants ?? []) {
    const config = orderMap.get(`${offer.name}::${variant.label}`);
    if (config) options.push({ label: variant.orderLabel ?? variant.label, config });
  }
  return { options, title: offer.name };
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
  const { options, defaultOption, title } = orderSetup(offer, orderMap);
  return (
    <OfferCard
      size="featured"
      eyebrow="Oblíbené"
      name={offer.name}
      description={offer.description}
      includes={offer.includes}
      variants={offer.variants}
      price={offer.price}
      unit={offer.unit}
      className={cn("sm:col-span-2", offer.tall && "lg:row-span-2")}
      aside={
        offer.howItWorks && (
          <HowItWorksDrawer
            name={offer.name}
            steps={offer.howItWorks}
            bookingHref={bookingHref}
            ctaLabel={ctaLabel}
            orderOptions={options}
            orderDefault={defaultOption}
            orderTitle={title}
            prefill={prefill}
          />
        )
      }
      cta={
        options.length > 0 ? (
          <PublicOrderSheet
            trigger="Objednat"
            title={title}
            options={options}
            defaultOption={defaultOption}
            triggerVariant="default"
            triggerSize="xl"
            prefill={prefill}
          />
        ) : (
          <SiteButton href={bookingHref}>{ctaLabel}</SiteButton>
        )
      }
      sideMedia={
        offer.photo && <PhotoFill photo={offer.photo} sizes="(min-width: 1024px) 30vw, 100vw" />
      }
    />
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
  const { options, defaultOption, title } = orderSetup(offer, orderMap);
  return (
    <OfferCard
      name={offer.name}
      description={offer.description}
      includes={offer.includes}
      variants={offer.variants}
      price={offer.price}
      unit={offer.unit}
      wide={offer.wide}
      className={cn(offer.wide && "sm:col-span-2")}
      media={
        offer.screenshot && (
          <div className="relative h-52 overflow-hidden rounded-box bg-background ring-1 ring-foreground/10">
            <Image
              src={offer.screenshot.src}
              alt={offer.screenshot.alt}
              fill
              sizes="(min-width: 1024px) 22rem, 90vw"
              className="object-cover object-top"
              style={offer.screenshot.position ? { objectPosition: offer.screenshot.position } : undefined}
            />
          </div>
        )
      }
      aside={
        offer.howItWorks && (
          <HowItWorksDrawer
            name={offer.name}
            steps={offer.howItWorks}
            bookingHref={bookingHref}
            ctaLabel={ctaLabel}
            orderOptions={options}
            orderDefault={defaultOption}
            orderTitle={title}
            prefill={prefill}
          />
        )
      }
      extra={
        offer.sampleHref && (
          <TextLink href={offer.sampleHref} variant="quiet" className="w-fit text-sm">
            Ukázka plánu (PDF)
          </TextLink>
        )
      }
      cta={
        options.length > 0 ? (
          <PublicOrderSheet
            trigger="Objednat"
            title={title}
            options={options}
            defaultOption={defaultOption}
            prefill={prefill}
          />
        ) : (
          <Link href={bookingHref} className="group inline-flex items-center gap-1 text-base">
            {/* The underline draws in from the left on hover, as thick as the letters. */}
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_0.09em] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-out group-hover:bg-[length:100%_0.09em] group-focus-visible:bg-[length:100%_0.09em]">
              Domluvit
            </span>
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )
      }
    />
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
                "relative min-h-56 overflow-hidden rounded-card bg-muted",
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
