"use client";

import { Info } from "lucide-react";

import { PublicOrderSheet, type PublicOrderConfig } from "@/components/site/public-order-sheet";
import { ServiceSteps } from "@/components/site/service-steps";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/components/ui/eyebrow";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";
import type { ServiceStep } from "@/lib/services-content";

// "Jak to probíhá" for one offer of the /sluzby/[id] mosaic: a quiet round
// icon button in the card's title row opening a drawer (right on desktop,
// from the bottom on a phone) with that offer's own steps, so each card
// explains just its one thing instead of a page-wide steps section.
// Its own CTA at the bottom mirrors the card's main one exactly: when the
// offer is orderable (orderConfig set), it opens the same QR-payment sheet
// instead of falling back to the old "Domluvit"/bookingHref link.
export function HowItWorksDrawer({
  name,
  steps,
  bookingHref,
  ctaLabel,
  orderConfig,
}: {
  name: string;
  steps: ServiceStep[];
  bookingHref: string;
  ctaLabel: string;
  orderConfig?: PublicOrderConfig;
}) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={`Jak to probíhá: ${name}`}
        title="Jak to probíhá"
        className="-mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground ring-1 ring-foreground/10 transition-colors hover:bg-muted hover:text-foreground"
      >
        <Info className="size-4" strokeWidth={1.75} />
      </DialogTrigger>
      <DialogContent className="gap-6 p-6 md:p-8">
        <DialogHeader className="pr-8">
          <Eyebrow>Jak to probíhá</Eyebrow>
          <DialogTitle className="text-2xl font-medium tracking-tight">{name}</DialogTitle>
        </DialogHeader>
        <ServiceSteps steps={steps} />
        {orderConfig ? (
          <PublicOrderSheet
            trigger="Objednat"
            title={name}
            config={orderConfig}
            triggerVariant="default"
            triggerSize="xl"
            triggerClassName="w-full justify-center sm:w-fit"
          />
        ) : (
          <SiteButton href={bookingHref} className="w-full sm:w-fit">
            {ctaLabel}
          </SiteButton>
        )}
      </DialogContent>
    </Dialog>
  );
}
