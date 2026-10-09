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
import { CtaBanner, Section } from "@/components/site/page-section";
import { ServicesList } from "@/components/site/services-list";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import {
  HERO_AVAILABILITY_LABEL,
  TRAINER_WHATSAPP_URL,
} from "@/lib/constants";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";
import { SERVICES_CONTENT } from "@/lib/services-content";
import { businessJsonLd } from "@/lib/structured-data";

// Title/description come from the root layout's defaults, which are written
// for this page.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const PROOF = [
  {
    icon: LineChart,
    title: "Plány podle dat",
    description: "Vycházíme z pravidelných měření a vašeho režimu.",
  },
  {
    icon: Smartphone,
    title: "Vše v aplikaci",
    description: "Plány i pokroky máte neustále v telefonu.",
  },
  {
    icon: Scale,
    title: "Žádné extrémy",
    description: "Udržitelná hmotnost a balanc pro normální život.",
  },
  {
    icon: MessageCircle,
    title: "Úvodní setkání zdarma",
    description: "Prvních 15–20 minut narovinu a bez závazků.",
  },
];

export default async function Home() {
  const lectures = await getPublishedUpcomingLectures().catch((error) => {
    console.error("getPublishedUpcomingLectures failed:", error);
    return [];
  });

  return (
    <>
      <JsonLd data={businessJsonLd()} />
      {/* Hero */}
      <section>
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 pt-12 pb-16 sm:pb-20 md:pt-16 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-20">
          <div className="flex flex-col items-start">
            <AvailabilityBadge accepting label={HERO_AVAILABILITY_LABEL} />
            <h1 className="mt-6 text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl">
              Kompletní péče o tělo, která{" "}
              <span className="text-wine">dává smysl</span>.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground text-pretty">
              Výživový poradce, kondiční trenér a masér v Brně i online. Ne
              jen pro sportovce, pro každého, komu na tom záleží.
            </p>
            <InlineBookingCta className="mt-10">
              Domluvit úvodní setkání
            </InlineBookingCta>
          </div>

          <div className="relative mx-auto w-full max-w-xs sm:max-w-sm lg:mr-0 lg:max-w-md">
            <div className="relative aspect-square w-full overflow-hidden rounded-4xl ring-1 ring-foreground/10">
              <Image
                src="/photo-hero-bench.jpg"
                alt="Martin Pavlovský, kondiční trenér, v posilovně v Brně"
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 90vw"
                className="object-cover object-[center_60%]"
              />
            </div>

            <div className="absolute inset-x-6 bottom-6 flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-background/70 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="relative size-10 shrink-0 overflow-hidden rounded-full ring-1 ring-foreground/10">
                  <Image
                    src="/photo-portrait.jpg"
                    alt="Martin Pavlovský, výživový poradce a trenér"
                    fill
                    sizes="40px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="text-sm font-medium">Martin Pavlovský</p>
                  <p className="text-xs text-muted-foreground">
                    Poradce · trenér · masér
                  </p>
                </div>
              </div>
              <Button
                size="icon"
                variant="outline"
                aria-label="Napsat na WhatsAppu"
                nativeButton={false}
                className="size-11 border-transparent bg-white/35 text-foreground shadow-none transition-colors hover:bg-white/45 dark:border-transparent dark:bg-white/35 dark:hover:bg-white/45"
                render={
                  <a
                    href={TRAINER_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsAppIcon className="size-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Proof strip */}
      <section className="bg-inverse text-inverse-foreground">
        <div className="mx-auto grid w-full max-w-6xl gap-x-8 gap-y-8 px-6 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-4">
          {PROOF.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex flex-col gap-2">
              <Icon className="size-5 shrink-0 text-inverse-foreground/70" strokeWidth={1.5} />
              <h3 className="font-medium text-inverse-foreground">{title}</h3>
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
        <ServicesList
          defaultOpen={false}
          services={SERVICES_CONTENT.map((service) => ({
            ...service,
            icon: <service.icon className="size-5" strokeWidth={1.5} />,
          }))}
        />
      </Section>

      {/* Client zone */}
      <Section>
        <AppShowcase
          eyebrow="Klientská zóna"
          title="Plán i pokrok na jednom místě."
          description="Termíny, měření, výživa i trénink — všechno máš po ruce v telefonu i na počítači."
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

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />

      {/* Upcoming lectures (only when there's at least one) — owns its own
          Section so the "show more" toggle can live in the header action
          slot, same top-right spot the services button uses. */}
      <NextLecture lectures={lectures} />
    </>
  );
}
