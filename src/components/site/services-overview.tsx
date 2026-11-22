import Image from "next/image";
import { ChevronRight, MapPin } from "lucide-react";

import { LinkButton } from "@/design-system/atoms/link-button";
import { DescriptionList } from "@/design-system/molecules/description-list";
import { FeatureList } from "@/design-system/molecules/feature-list";
import { OfferCard } from "@/design-system/organisms/offer-card";
import {
  resolveServiceContent,
  SERVICES_CONTENT,
  type ServiceContent,
  type ServicesListContext,
} from "@/lib/services-content";
import { cn } from "@/lib/utils";

// The services overview, built only from the design system's OfferCard (the
// same card the /sluzby/[id] pages use). `full` on /sluzby: what it is,
// where, who it's for, what you get, with a photo tile beside it (prices stay
// on the detail page). `brief` on the homepage: three columns, a photo on top,
// two sentences, a starting price and a link. Content comes from each
// service's `overview`.
export type ServicesOverviewVariant = "full" | "brief";

function ServiceCard({
  service,
  variant,
}: {
  service: ServiceContent;
  variant: ServicesOverviewVariant;
}) {
  const overview = service.overview;
  const full = variant === "full";
  // Homepage: the service's photo on top of the card, in OfferCard's
  // `media` slot, framed like the screenshots on a detail page.
  const media = !full ? (service.overview?.cardPhoto ?? service.listPhoto ?? service.gallery?.[0]) : undefined;

  return (
    <OfferCard
      // /sluzby: the big type of a service page's main offer (e.g. Balíček
      // Výživa), without its „Oblíbené“; the homepage keeps the default size.
      size={full ? "featured" : "default"}
      name={service.name}
      description={full ? (overview?.summary ?? service.intro) : (overview?.teaser ?? service.intro)}
      extra={
        full && overview ? (
          <div className="flex flex-col gap-6">
            <DescriptionList
              layout="icon"
              items={[{ label: "Kde", value: overview.place, icon: <MapPin /> }]}
            />
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <h4 className="text-h4">Pro koho to je</h4>
                <FeatureList items={overview.forWhom} size="sm" />
              </div>
              <div className="flex flex-col gap-3">
                <h4 className="text-h4">Co z toho máš</h4>
                <FeatureList items={overview.gains} size="sm" />
              </div>
            </div>
          </div>
        ) : undefined
      }
      media={
        media && (
          <div className="relative h-52 overflow-hidden rounded-box bg-muted">
            <Image
              src={media.src}
              alt={media.alt}
              fill
              sizes="(min-width: 1024px) 22rem, 90vw"
              className="object-cover"
              style={media.position ? { objectPosition: media.position } : undefined}
            />
          </div>
        )
      }
      className="h-full"
      // A starting price only: no unit, which would describe one concrete
      // offer („/ jedna partie“) rather than the whole service.
      price={`od ${service.price}`}
      action={(button) => (
        <LinkButton href={`/sluzby/${service.id}`} cta {...button}>
          Zjistit víc
          <ChevronRight className="size-4" />
        </LinkButton>
      )}
    />
  );
}

export function ServicesOverview({
  variant,
  context = "sluzby",
}: {
  variant: ServicesOverviewVariant;
  context?: ServicesListContext;
}) {
  const services = SERVICES_CONTENT.map((service) => resolveServiceContent(service, context));

  // Homepage: three columns, výživa and trénink with their photo on top,
  // the two smaller services stacked in the third.
  if (variant === "brief") {
    const withPhoto = services.filter((service) => service.listPhoto ?? service.gallery?.[0]);
    const rest = services.filter((service) => !(service.listPhoto ?? service.gallery?.[0]));
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {withPhoto.map((service) => (
          <ServiceCard key={service.id} service={service} variant={variant} />
        ))}
        <div className="grid gap-4 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          {rest.map((service) => (
            <ServiceCard key={service.id} service={service} variant={variant} />
          ))}
        </div>
      </div>
    );
  }

  // Each card next to its photos, half and half; on a phone the photos
  // follow their own card. /sluzby: one photo, on every other row before
  // the card. The tile is the same one ServiceOffers puts between offers on
  // a detail page.
  let photoRow = 0;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {services.map((service) => {
        const ownPhoto = service.overview?.photo ?? service.listPhoto ?? service.gallery?.[0];
        const photos = ownPhoto ? [ownPhoto] : [];
        if (photos.length === 0) {
          return <ServiceCard key={service.id} service={service} variant={variant} />;
        }
        const photoFirst = photoRow++ % 2 === 1;
        return (
          <div key={service.id} className="grid gap-4 lg:col-span-2 lg:grid-cols-2">
            <ServiceCard service={service} variant={variant} />
            <div
              className={cn(
                "grid gap-4",
                photos.length > 1 && "grid-cols-2",
                photoFirst && "lg:order-first"
              )}
            >
              {photos.map((tile) => (
                <div key={tile.src} className="relative min-h-56 overflow-hidden rounded-card bg-muted">
                  <Image
                    src={tile.src}
                    alt={tile.alt}
                    fill
                    sizes={photos.length > 1 ? "(min-width: 1024px) 25vw, 50vw" : "(min-width: 1024px) 50vw, 100vw"}
                    className="object-cover"
                    style={tile.position ? { objectPosition: tile.position } : undefined}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
