import type { Metadata } from "next";
import Image from "next/image";
import {
  LineChart,
  MessageCircle,
  Scale,
  Smartphone,
} from "lucide-react";

import { AppShowcase } from "@/components/site/app-screenshot";
import { AvailabilityBadge } from "@/components/site/availability-badge";
import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { JsonLd } from "@/components/site/json-ld";
import { NextLecture } from "@/components/site/next-lecture";
import { Section } from "@/design-system/layout/section";
import { ServicesAccordion } from "@/components/site/services-accordion";
import {
  HERO_AVAILABILITY_LABEL,
} from "@/lib/constants";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";
import { businessJsonLd } from "@/lib/structured-data";
import { pageContainerVariants } from "@/design-system/layout/page-container";
import { cn } from "@/lib/utils";

// Title/description come from the root layout's defaults, which are written
// for this page.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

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

// Martin's own outline, grown all round in a tone halfway between the status
// pill's ink-100 and ink-200 and fading out, placed behind the cut-out so he
// doesn't sit flat on the background. The mask is the cut-out's alpha grown
// and feathered (320px of padding at 1000px wide on the sides and top; below
// the shoulders it runs straight down past the edge, widening slightly,
// instead of curling back in to the waist), generated once from
// hero-martin-ruce.png. It's 164% of the photo's width and sits on the
// same bottom edge, so drop it into a relative box the photo fills.
function HeroGlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-[-32%] -z-10 aspect-[1640/2081] w-[164%]"
      style={{
        backgroundColor: "color-mix(in srgb, var(--ink-100), var(--ink-200))",
        maskImage: "url(/hero-martin-ruce-silueta.png)",
        maskSize: "100% 100%",
        WebkitMaskImage: "url(/hero-martin-ruce-silueta.png)",
        WebkitMaskSize: "100% 100%",
      }}
    />
  );
}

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
        <div className={cn(pageContainerVariants({ layout: "plain" }), "grid gap-6 pt-10 md:pt-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12 lg:pt-0")}>
          <div className="flex flex-col items-start pb-12 sm:pb-0 lg:self-center lg:pb-4">
            {/* The status pill: above the headline from sm up, on a phone
                just the dot and text, centered over the full-width button
                (below). */}
            <AvailabilityBadge
              accepting
              label={HERO_AVAILABILITY_LABEL}
              className="hidden sm:inline-flex"
            />
            <h1 className="text-display sm:mt-6">
              Výživa, trénink a regenerace, které{" "}
              dávají smysl.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground text-pretty">
              Výživový poradce, kondiční trenér a masér v Brně i online.
              Nejen pro sportovce, pro každého, komu na tom záleží.
            </p>
            {/* On a phone the big photo would push the headline and button
                below the fold, so the cut-out sits in a full-width card (the
                status pill's tone) under the headline and subheading, right
                above the status and button. From sm up the big photo
                shows instead. */}
            <div className="relative mt-8 h-64 w-full overflow-hidden rounded-2xl bg-secondary sm:hidden">
              <Image
                src="/hero-martin-ruce.png"
                alt="Martin Pavlovský se založenýma rukama, výživový poradce a kondiční trenér"
                width={1000}
                height={1762}
                priority
                sizes="200px"
                className="absolute top-[6%] left-1/2 h-[106%] w-auto max-w-none -translate-x-1/2"
              />
            </div>
            <AvailabilityBadge
              accepting
              label={HERO_AVAILABILITY_LABEL}
              className="mt-8 self-center border-0 bg-transparent px-0 sm:hidden"
            />
            <InlineBookingCta className="mt-3 sm:mt-10">
              Domluvit úvodní setkání
            </InlineBookingCta>
          </div>

          {/* Clipped at the bottom edge only (the photo is pushed a little
              below it, so the torso reads shorter); the glow stays free at
              the top and sides. */}
          <div
            className="relative mx-auto hidden w-full max-w-lg self-end sm:block sm:max-w-xl lg:-mr-10 lg:max-w-none"
            style={{ clipPath: "inset(-100vh -100vw 0 -100vw)" }}
          >
            {/* Portrait cut-out: height-capped and centered, in a box the
                size of the photo so the glow lines up with it; its bottom 9%
                hangs below the clip edge so the torso reads shorter. */}
            <div className="relative mx-auto mt-8 -mb-[2.9rem] aspect-[1400/2467] h-[32rem] lg:mt-12 lg:-mb-[3.3rem] lg:h-[37rem]">
              <HeroGlow />
              <Image
                src="/hero-martin-ruce.png"
                alt="Martin Pavlovský se založenýma rukama, výživový poradce a kondiční trenér"
                width={1000}
                height={1762}
                priority
                sizes="320px"
                className="block h-full w-full"
              />
            </div>

          </div>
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
        title="Tři pilíře, jeden plán."
        description="Vyber si jeden. Nebo je spoj do jednoho plánu."
      >
        <ServicesAccordion context="home" />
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
