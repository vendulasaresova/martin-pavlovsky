import type { Metadata } from "next";
import {
  LineChart,
  MessageCircle,
  Scale,
  Smartphone,
} from "lucide-react";

import { AppShowcase } from "@/components/site/app-screenshot";
import { AvailabilityBadge } from "@/components/site/availability-badge";
import {
  HeroCutoutCard,
  HeroCutoutFigure,
  type HeroCutoutPhoto,
} from "@/components/site/hero-cutout";
import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { JsonLd } from "@/components/site/json-ld";
import { NextLecture } from "@/components/site/next-lecture";
import { Section } from "@/design-system/layout/section";
import { ServicesOverview } from "@/components/site/services-overview";
import {
  HERO_AVAILABILITY_LABEL,
} from "@/lib/constants";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";
import { businessJsonLd } from "@/lib/structured-data";
import { pageContainerVariants } from "@/design-system/layout/page-container";
import { cn } from "@/lib/utils";

const PROOF = [
  {
    icon: LineChart,
    title: "Plány podle dat",
    description: "Vycházím z pravidelných měření a tvého režimu.",
  },
  {
    icon: Smartphone,
    title: "Vše v aplikaci",
    description: "Plány i pokroky máš pořád v telefonu.",
  },
  {
    icon: Scale,
    title: "Žádné extrémy",
    description: "Udržitelná hmotnost a balanc pro normální život.",
  },
  {
    icon: MessageCircle,
    title: "Úvodní setkání zdarma",
    description: "Krátký hovor, cca 15 minut. Na rovinu a bez závazků.",
  },
];

const HERO_PHOTO: HeroCutoutPhoto = {
  src: "/hero-martin-ruce.png",
  silhouette: "/hero-martin-ruce-silueta.png",
  alt: "Martin Pavlovský se založenýma rukama, výživový poradce a kondiční trenér",
};

// Title/description come from the root layout's defaults, which are written
// for this page.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const lectures = await getPublishedUpcomingLectures().catch((error) => {
    console.error("getPublishedUpcomingLectures failed:", error);
    return [];
  });

  return (
    <>
      <JsonLd data={businessJsonLd()} />
      {/* Hero */}
      <section className="overflow-x-clip">
        {/* No bottom padding: the cut-out photo stands on the dark proof strip
            below, cut off at the waist by its edge. */}
        <div className={cn(pageContainerVariants({ layout: "plain" }), "grid gap-6 pt-6 md:pt-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12 lg:pt-0")}>
          <div className="flex flex-col items-start pb-12 sm:pb-0 lg:self-center lg:pb-4">
            {/* The status pill: above the headline, same on phone as on
                larger screens. */}
            <AvailabilityBadge accepting label={HERO_AVAILABILITY_LABEL} />
            <h1 className="text-display mt-4 sm:mt-6">
              Výživa, trénink a regenerace, které{" "}
              dávají smysl.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground text-pretty">
              Výživový poradce, kondiční trenér a masér v Brně i online.
              Nejen pro sportovce, pro každého, komu na tom záleží.
            </p>
            {/* On a phone the big photo would push the headline and button
                below the fold, so it sits in a card under the subheading. */}
            <HeroCutoutCard photo={HERO_PHOTO} className="mt-8" />
            <InlineBookingCta className="mt-8 sm:mt-10">
              Domluvit úvodní setkání
            </InlineBookingCta>
          </div>

          <HeroCutoutFigure photo={HERO_PHOTO} />
        </div>
      </section>

      {/* Proof strip */}
      <section className="bg-inverse text-inverse-foreground">
        <div className={cn(pageContainerVariants({ layout: "plain" }), "grid gap-x-8 gap-y-8 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-4")}>
          {PROOF.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex flex-col gap-2">
              <Icon className="size-5 shrink-0 text-inverse-foreground/70" strokeWidth={1.5} />
              <h3 className="text-h3 text-inverse-foreground">{title}</h3>
              <p className="text-sm text-inverse-foreground/70 text-pretty">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <Section
        id="sluzby"
        eyebrow="Služby"
        title="Víc pilířů, jeden cíl."
        description="Vyber si jeden. Nebo je spoj do jednoho plánu."
      >
        <ServicesOverview variant="brief" context="home" />
      </Section>

      {/* Client zone */}
      <Section>
        <AppShowcase
          eyebrow="Klientská zóna"
          title="Plán i pokrok na jednom místě."
          description="Termíny, měření, výživa i trénink. Všechno máš po ruce v telefonu i na počítači."
          items={[
            "Výsledky měření v grafech, ať vidíš, co se mění",
            "Výživový a tréninkový plán vždycky po ruce",
            "Rezervace termínů a uvolněná místa na jednom místě",
          ]}
          tiles={[
            { src: "/klientska-zona-prehled.png", alt: "Přehled v klientské zóně" },
            {
              src: "/klientska-zona-historie.png",
              alt: "Historie sezení s poznámkou od Martina v klientské zóně",
              zoom: 1.5,
              focus: "0% 0%",
            },
            {
              src: "/klientska-zona-mereni.png",
              alt: "Pavoukový graf tělesného složení v klientské zóně",
              zoom: 1.9,
              focus: "15.5% 0%",
            },
          ]}
        />
      </Section>

      {/* Upcoming lectures (only when there's at least one) — owns its own
          Section so the "show more" toggle can live in the header action
          slot, same top-right spot the services button uses. */}
      <NextLecture lectures={lectures} />
    </>
  );
}
