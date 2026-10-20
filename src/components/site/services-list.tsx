"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { Check, ChevronRight, Layers, MapPin, Plus } from "lucide-react";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { SiteButton } from "@/components/site/site-button";
import type { ServiceContent } from "@/lib/services-content";

// icon comes in pre-rendered (a ReactNode), not as the LucideIcon component
// reference ServiceContent normally carries — a function reference isn't
// serializable across the server→client boundary this component sits on,
// see the page for where it's rendered.
export type ServiceListItem = Omit<ServiceContent, "icon"> & {
  icon: ReactNode;
  // Optional overrides for the expanded panel's photo (see
  // services-accordion.tsx, which feeds the service's first collage photo).
  imageAlt?: string;
  imagePosition?: string;
};

// Neither a card grid (needs a click per service to see anything) nor
// alternating photo rows (too close to what the old tabbed panels already
// looked like, just untabbed) — a flush, hairline-divided list instead,
// same accordion mechanics and "+" → "×" wine-accent marker as the FAQ
// (components/site/faq.tsx). Collapsed it's a scannable price list; opening
// one reveals the same photo/includes/format/CTA content in place, no
// navigation, no page fighting for attention with two panels no one's
// looking at.
// defaultOpen=false starts every item collapsed (homepage teaser); the
// services page keeps the first one open.
export function ServicesList({
  services,
  defaultOpen = true,
}: {
  services: ServiceListItem[];
  defaultOpen?: boolean;
}) {
  return (
    <AccordionPrimitive.Root
      defaultValue={defaultOpen && services[0] ? [services[0].id] : []}
      className="divide-y divide-border/60"
    >
      {services.map((service) => {
        return (
          <AccordionPrimitive.Item key={service.id} value={service.id}>
            <AccordionPrimitive.Header>
              <AccordionPrimitive.Trigger className="group/service flex w-full cursor-pointer items-center gap-4 rounded-lg py-6 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:gap-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground transition-colors group-data-[panel-open]/service:bg-wine group-data-[panel-open]/service:text-wine-foreground">
                  {service.icon}
                </span>
                <span className="flex-1 text-lg font-medium tracking-tight text-balance transition-colors group-hover/service:text-wine group-data-[panel-open]/service:text-wine sm:text-xl">
                  {service.name}
                </span>
                <span
                  aria-hidden
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-full border border-transparent bg-foreground text-background transition-[transform,background-color,border-color,color] duration-300 ease-out group-data-[panel-open]/service:rotate-45 group-data-[panel-open]/service:border-border group-data-[panel-open]/service:bg-background group-data-[panel-open]/service:text-foreground"
                >
                  {/* Slow, quiet "there's more here" nudge — a ring that
                      breathes outward and fades, not the icon itself, so it
                      reads as an invitation rather than a loading state.
                      Hidden via visibility, not display/hidden or opacity —
                      display:none pauses (and on return, restarts) a running
                      CSS animation, which desynced this ring from the other
                      collapsed item's the moment you opened and re-closed
                      one; opacity would conflict with the animation's own
                      opacity keyframes. visibility:hidden leaves the
                      animation's clock running untouched either way, so
                      every collapsed ring stays in phase no matter what you
                      click. */}
                  <span className="absolute inset-0 visible animate-[service-nudge_2s_ease-out_infinite] rounded-full ring-[1.5px] ring-ring group-data-[panel-open]/service:invisible" />
                  <Plus className="size-4" strokeWidth={2} />
                </span>
              </AccordionPrimitive.Trigger>
            </AccordionPrimitive.Header>

            <AccordionPrimitive.Panel className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height,opacity] duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0">
              <div className="pb-8">
                <div
                  className={
                    service.image
                      ? "grid gap-8 rounded-2xl bg-card p-6 ring-1 ring-foreground/10 lg:grid-cols-[1fr_28rem] lg:p-8"
                      : "grid gap-8 rounded-2xl bg-card p-6 ring-1 ring-foreground/10 lg:p-8"
                  }
                >
                  {service.image && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl lg:order-2 lg:aspect-auto lg:h-full">
                      <Image
                        src={service.image}
                        alt={service.imageAlt ?? `${service.name}, Martin Pavlovský, Brno`}
                        fill
                        sizes="(min-width: 1024px) 28rem, 90vw"
                        className="object-cover"
                        style={service.imagePosition ? { objectPosition: service.imagePosition } : undefined}
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-6">
                    <dl className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2.5">
                        <Layers className="size-4 shrink-0" />
                        <dd>
                          od <span className="font-medium">{service.price}</span>{" "}
                          {service.unit}
                        </dd>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="size-4 shrink-0" />
                        <dd>{service.format}</dd>
                      </div>
                    </dl>

                    <p className="text-sm text-muted-foreground text-pretty">
                      {service.intro}
                    </p>

                    {service.pillarOffers && service.pillarOffers.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <p className="text-sm font-medium">Co nabízím</p>
                        <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
                          {service.pillarOffers.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                              <Check className="mt-0.5 size-4 shrink-0 text-wine" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* The detail page is the main step from an overview card;
                        booking is the secondary one. Masáž books directly
                        (bookingHref), so it keeps its own label instead of
                        the intro call's. */}
                    <div className="flex flex-wrap gap-3">
                      <SiteButton href={`/sluzby/${service.id}`}>
                        Celý detail služby
                        <ChevronRight className="size-4" />
                      </SiteButton>
                      <InlineBookingCta href={service.bookingHref} variant="ghost">
                        {service.bookingHref ? service.ctaLabel : "Domluvit úvodní setkání"}
                      </InlineBookingCta>
                    </div>
                  </div>
                </div>
              </div>
            </AccordionPrimitive.Panel>
          </AccordionPrimitive.Item>
        );
      })}
    </AccordionPrimitive.Root>
  );
}
