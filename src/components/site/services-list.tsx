"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Check, ChevronRight, Layers, MapPin } from "lucide-react";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { SiteButton } from "@/components/site/site-button";
import type { ServiceContent } from "@/lib/services-content";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/design-system/molecules/accordion";
import { Card } from "@/design-system/molecules/card";
import { cn } from "@/lib/utils";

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
// the design system's web accordion, same as the FAQ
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
    <Accordion
      variant="web"
      defaultValue={defaultOpen && services[0] ? [services[0].id] : []}
    >
      {services.map((service) => {
        return (
          <AccordionItem key={service.id} value={service.id}>
            <AccordionTrigger>
              <IconChip size="xl">{service.icon}</IconChip>
              {service.name}
            </AccordionTrigger>

            <AccordionPanel>
              <div className="pb-2">
                <Card
                  className={cn(
                    "grid gap-8 p-6 text-base lg:p-8",
                    service.image && "lg:grid-cols-[1fr_28rem]"
                  )}
                >
                  {service.image && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card lg:order-2 lg:aspect-auto lg:h-full">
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
                              <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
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
                </Card>
              </div>
            </AccordionPanel>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
