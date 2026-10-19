import type { ReactNode } from "react";
import Image from "next/image";
import { Check, Layers, MapPin } from "lucide-react";

import { SiteButton, type SiteButtonVariant } from "@/components/site/site-button";
import type { CollagePhoto } from "@/lib/services-content";
import { cn } from "@/lib/utils";

// Every booking CTA on the marketing site sends the visitor to /rezervace,
// where the date is picked — one place for booking instead of an in-place
// widget on each page.
// Photos as one collage block, slightly rounded corners and a small gap so
// it reads as one piece rather than loose photos. The first photo is always
// the big tile on the left (the hero of the set):
//   3 photos — the other two stacked beside it (3 cols × 2 rows)
//   4 photos — beside it a row of two small tiles and a row with the one
//              photo marked `wide`, in whichever order the array lists them
const COLLAGE_GRID: Record<3 | 4, string> = {
  3: "aspect-[3/2] grid-cols-3",
  4: "aspect-[16/10] grid-cols-4",
};

function PhotoCollage({ photos }: { photos: CollagePhoto[] }) {
  const count = photos.length >= 4 ? 4 : 3;
  const shown = photos.slice(0, count);
  const tileClass = (photo: CollagePhoto, index: number) =>
    index === 0 ? "col-span-2 row-span-2" : count === 4 && photo.wide ? "col-span-2" : "";
  return (
    // Always its own aspect ratio — the photos keep their proportions and
    // set the row height; the price card beside it stretches to match.
    <div className={cn("grid w-full grid-rows-2 gap-2 self-start sm:gap-3", COLLAGE_GRID[count])}>
      {shown.map((photo, index) => (
        <div
          key={photo.src}
          className={cn("relative overflow-hidden rounded-xl bg-muted", tileClass(photo, index))}
        >
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes={
              index === 0 || tileClass(photo, index).includes("col-span-2")
                ? "(min-width: 1024px) 40vw, 66vw"
                : "(min-width: 1024px) 20vw, 33vw"
            }
            className="object-cover"
            style={photo.position ? { objectPosition: photo.position } : undefined}
            priority={index === 0}
          />
        </div>
      ))}
    </div>
  );
}

export function ServiceBookingSection({
  image,
  gallery,
  placeholderIcon,
  name,
  price,
  unit,
  format,
  ctaLabel,
  bookingHref = "/rezervace",
  sampleHref,
  includes,
}: {
  image?: string;
  gallery?: CollagePhoto[];
  placeholderIcon: ReactNode;
  name: string;
  price: string;
  unit: string;
  format: string;
  ctaLabel: string;
  bookingHref?: string;
  sampleHref?: string;
  includes?: string[];
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch">
      {gallery && gallery.length >= 3 ? (
        <PhotoCollage photos={gallery} />
      ) : image ? (
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl bg-muted lg:aspect-auto lg:h-full">
          <Image
            src={image}
            alt={`${name}, Martin Pavlovský, Brno`}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="object-cover"
            priority
          />
        </div>
      ) : (
        <div className="flex aspect-[3/2] w-full items-center justify-center rounded-2xl bg-muted lg:aspect-auto lg:h-full">
          {placeholderIcon}
        </div>
      )}

      {/* Stretches to the photo's height on desktop; price on top, what it
          buys in the middle, the CTA pinned to the bottom. */}
      <div className="flex flex-col rounded-2xl bg-card p-6">
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex items-center gap-2.5">
            <Layers className="size-4 shrink-0 text-muted-foreground" />
            <dd className="font-medium">
              {price} {unit}
            </dd>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="size-4 shrink-0 text-muted-foreground" />
            <dd>{format}</dd>
          </div>
        </dl>

        {includes && includes.length > 0 && (
          <div className="mt-4 border-t border-border/60 pt-4">
            <p className="text-sm font-medium">Co dostaneš</p>
            {/* Same wine-check list as FeatureList (page-section.tsx) — not
                imported from there, page-section already imports this file. */}
            <ul className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
              {includes.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-wine" />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-6">
          <SiteButton href={bookingHref} className="w-full">
            {ctaLabel}
          </SiteButton>
          {sampleHref && (
            <SiteButton href={sampleHref} variant="outline" external>
              Stáhnout ukázku
            </SiteButton>
          )}
        </div>
      </div>
    </div>
  );
}

export function InlineBookingCta({
  children,
  href = "/rezervace",
  variant = "primary",
  className,
}: {
  children: ReactNode;
  href?: string;
  variant?: SiteButtonVariant;
  className?: string;
}) {
  return (
    <SiteButton href={href} variant={variant} className={className}>
      {children}
    </SiteButton>
  );
}
