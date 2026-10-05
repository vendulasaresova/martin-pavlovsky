import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Layers, MapPin } from "lucide-react";

import { SiteButton, type SiteButtonVariant } from "@/components/site/site-button";

// Every booking CTA on the marketing site sends the visitor to /rezervace,
// where the date is picked — one place for booking instead of an in-place
// widget on each page.
export function ServiceBookingSection({
  image,
  placeholderIcon,
  name,
  price,
  unit,
  format,
  ctaLabel,
  sampleHref,
}: {
  image?: string;
  placeholderIcon: ReactNode;
  name: string;
  price: string;
  unit: string;
  format: string;
  ctaLabel: string;
  sampleHref?: string;
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-start">
      {image ? (
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl bg-muted lg:aspect-auto lg:h-full">
          <Image
            src={image}
            alt={name}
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

      <div className="flex flex-col gap-6 rounded-2xl bg-card p-6">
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

        <Link
          href="/cenik"
          className="-mt-2 w-fit text-sm text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
        >
          Zobrazit celý ceník
        </Link>

        <SiteButton href="/rezervace" className="w-full">
          {ctaLabel}
        </SiteButton>

        {sampleHref && (
          <SiteButton href={sampleHref} variant="outline" external>
            Stáhnout ukázku
          </SiteButton>
        )}
      </div>
    </div>
  );
}

export function InlineBookingCta({
  children,
  variant = "primary",
  className,
}: {
  children: ReactNode;
  variant?: SiteButtonVariant;
  className?: string;
}) {
  return (
    <SiteButton href="/rezervace" variant={variant} className={className}>
      {children}
    </SiteButton>
  );
}
