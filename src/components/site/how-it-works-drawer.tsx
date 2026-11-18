"use client";

import { Info } from "lucide-react";

import { PublicOrderSheet, type PublicOrderOption } from "@/components/site/public-order-sheet";
import { ServiceSteps } from "@/components/site/service-steps";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import type { ServiceStep } from "@/lib/services-content";

// "Jak to probíhá" for one offer of the /sluzby/[id] mosaic: a quiet round
// icon button in the card's title row opening a drawer (right on desktop,
// from the bottom on a phone) with that offer's own steps, so each card
// explains just its one thing instead of a page-wide steps section.
// Its own CTA at the bottom mirrors the card's main one exactly: when the
// offer is orderable (orderOptions set), it opens the same QR-payment sheet
// instead of falling back to the old "Domluvit"/bookingHref link.
export function HowItWorksDrawer({
  name,
  steps,
  bookingHref,
  ctaLabel,
  orderOptions,
  orderDefault,
  orderTitle,
  prefill,
}: {
  name: string;
  steps: ServiceStep[];
  bookingHref: string;
  ctaLabel: string;
  orderOptions?: PublicOrderOption[];
  // Preselected variant and sheet title, as on the card's own Objednat.
  orderDefault?: number;
  orderTitle?: string;
  prefill?: { name: string; email: string; phone: string | null };
}) {
  return (
    <Sheet>
      <SheetTrigger
        aria-label={`Jak to probíhá: ${name}`}
        title="Jak to probíhá"
        className="-mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:bg-muted hover:text-foreground"
      >
        <Info className="size-4" strokeWidth={1.75} />
      </SheetTrigger>
      <SheetContent className="gap-6 p-6 md:p-8">
        <SheetHeader className="pr-8">
          <Eyebrow>Jak to probíhá</Eyebrow>
          <SheetTitle className="text-h1">{name}</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4">
          <ServiceSteps steps={steps} />
        {orderOptions && orderOptions.length > 0 ? (
          <PublicOrderSheet
            trigger="Objednat"
            title={orderTitle ?? name}
            options={orderOptions}
            defaultOption={orderDefault}
            triggerVariant="default"
            triggerSize="xl"
            triggerClassName="w-full justify-center sm:w-fit"
            prefill={prefill}
          />
        ) : (
          <SiteButton href={bookingHref} className="w-full sm:w-fit">
            {ctaLabel}
          </SiteButton>
        )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
