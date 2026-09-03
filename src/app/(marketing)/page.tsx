import Image from "next/image";
import {
  Activity,
  Apple,
  BadgeCheck,
  Dumbbell,
  HandHeart,
  MapPin,
  Send,
  Video,
} from "lucide-react";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { AvailabilityBadge } from "@/components/site/availability-badge";
import { NextLecture } from "@/components/site/next-lecture";
import { FeatureList, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Tile } from "@/components/ui/tile";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";
import { dateKeyLocal, formatCzechShortDate, formatCzechTime } from "@/lib/date";

// The booking widget needs a fresh read of availability_windows/calendar_events
// on every visit — baking it into a static build would show stale slots and
// risk double-booking, so this page can't be statically prerendered.
export const dynamic = "force-dynamic";

const PROOF = [
  { icon: Activity, label: "Měření složení těla na přístroji InBody" },
  { icon: MapPin, label: "Brno — Modřice · nám. SNP · Jundrov" },
  { icon: Video, label: "Konzultace online přes Google Meet" },
  { icon: BadgeCheck, label: "První konzultace nezávazně a zdarma" },
];

const SERVICES = [
  {
    icon: Apple,
    name: "Výživa",
    href: "/sluzby#vyziva",
    description:
      "Plán jako sada pravidel, ne jídelníček na den. Žádné vážení, žádné odříkání.",
  },
  {
    icon: Dumbbell,
    name: "Trénink a pohyb",
    href: "/sluzby#trenink",
    description:
      "Strukturovaný plán do posilovny i domů. Volitelně osobní tréninky v Brně.",
  },
  {
    icon: HandHeart,
    name: "Masáže",
    href: "/sluzby#masaz",
    description:
      "Sportovní a regenerační masáž jako součást systému — ne odbytá hodina na stole.",
  },
];

const ZONE = [
  "Tréninkový plán a jídelníček",
  "Historie měření a InBody",
  "Přehled plateb a termínů",
];

export default async function Home() {
  // A DB/RPC hiccup in the booking widget shouldn't be able to take down
  // the whole marketing page — degrade to the widget's own "no slots"
  // fallback instead of throwing through the page render.
  const slots = await getPublicAvailableSlots().catch((error) => {
    console.error("getPublicAvailableSlots failed:", error);
    return [];
  });
  const lectures = await getPublishedUpcomingLectures().catch((error) => {
    console.error("getPublishedUpcomingLectures failed:", error);
    return [];
  });

  const daySlotsMap = new Map<string, DaySlots>();
  for (const slot of slots) {
    const key = dateKeyLocal(slot.startsAt);
    let day = daySlotsMap.get(key);
    if (!day) {
      day = { dateKey: key, label: formatCzechShortDate(slot.startsAt), slots: [] };
      daySlotsMap.set(key, day);
    }
    day.slots.push({
      startsAtISO: slot.startsAt.toISOString(),
      endsAtISO: slot.endsAt.toISOString(),
      timeLabel: formatCzechTime(slot.startsAt),
    });
  }
  const daySlots = Array.from(daySlotsMap.values());

  return (
    <>
      {/* Hero */}
      <section className="border-b border-border/60">
        <div className="mx-auto grid w-full max-w-5xl gap-12 px-6 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <AvailabilityBadge accepting />
            <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">
              Kompletní péče o tělo, která{" "}
              <span className="text-wine">dává smysl</span>.
            </h1>
            <p className="text-lg text-muted-foreground text-pretty">
              Ne jen pro sportovce — pro každého, komu na tom záleží. Výživa,
              trénink a masáže, co do sebe zapadají.
            </p>
            <SiteButton href="#kontakt">Domluvit konzultaci</SiteButton>
            <dl className="mt-2 flex gap-10">
              <div>
                <dt className="text-3xl font-medium tracking-tight">6 let</dt>
                <dd className="text-sm text-muted-foreground">
                  praxe na volné noze
                </dd>
              </div>
              <div>
                <dt className="text-3xl font-medium tracking-tight">
                  Bc. + Mgr.
                </dt>
                <dd className="text-sm text-muted-foreground">
                  Fakulta sportovních studií
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-4xl ring-1 ring-foreground/10">
              <Image
                src="/photo-hero-bench.jpg"
                alt="Martin Pavlovský v posilovně"
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 90vw"
                className="object-cover"
              />
            </div>
            <div className="absolute inset-x-6 bottom-6 flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-background/70 p-4 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="relative size-10 shrink-0 overflow-hidden rounded-full ring-1 ring-foreground/10">
                  <Image
                    src="/photo-portrait.jpg"
                    alt="Martin Pavlovský"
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
                aria-label="Napsat na WhatsAppu"
                nativeButton={false}
                render={
                  <a
                    href={TRAINER_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <Send className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Proof strip */}
      <section className="border-b border-border/60 bg-muted/40">
        <div className="mx-auto grid w-full max-w-5xl gap-x-8 gap-y-5 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {PROOF.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-start gap-3">
              <Icon
                className="mt-0.5 size-5 shrink-0 text-wine"
                strokeWidth={1.5}
              />
              <span className="text-sm text-muted-foreground text-pretty">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <Section
        id="sluzby"
        eyebrow="Služby"
        title="Tři pilíře, jeden plán."
        description="Začni u jednoho, přiber další, když dává smysl — nebo je propoj."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {SERVICES.map((service) => (
            <Tile
              key={service.name}
              title={service.name}
              icon={service.icon}
              href={service.href}
              size="lg"
            >
              <p className="text-sm text-muted-foreground">
                {service.description}
              </p>
            </Tile>
          ))}
        </div>
        <div className="mt-8">
          <SiteButton href="/sluzby" variant="outline">
            Všechny služby podrobně
          </SiteButton>
        </div>
      </Section>

      {/* Client zone */}
      <Section>
        <div className="rounded-3xl bg-muted p-8 sm:p-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-md flex-col gap-3">
              <Eyebrow>Klientská zóna</Eyebrow>
              <h2 className="text-2xl font-medium tracking-tight text-balance">
                Všechno na jednom místě.
              </h2>
              <p className="text-muted-foreground text-pretty">
                Plán, jídelníček, historie měření i platby — žádné PDF ztracené
                v e-mailu.
              </p>
              <SiteButton href="/login" variant="outline" className="mt-1 w-fit">
                Přihlásit se do zóny
              </SiteButton>
            </div>
            <FeatureList items={ZONE} className="text-sm lg:w-64 lg:shrink-0" />
          </div>
        </div>
      </Section>

      {/* Next lecture (only when there is one coming up) */}
      {lectures.length > 0 && (
        <Section
          id="prednasky"
          eyebrow="Přednášky a workshopy"
          title="Nejbližší termín."
          description="Kapacita bývá omezená — místo si drž včas."
        >
          <NextLecture lectures={lectures} />
        </Section>
      )}

      {/* Booking — dark, reads as the top of the footer */}
      <section id="kontakt" className="bg-foreground text-background">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
          <Eyebrow className="text-background/50">Rezervace</Eyebrow>
          <h2 className="text-3xl font-medium tracking-tight text-balance">
            Domluvme si první konzultaci.
          </h2>
          <p className="max-w-md opacity-70 text-pretty">
            Vyber si volný termín — potvrzení přijde na e-mail. Nezávazně a
            zdarma.
          </p>

          <div className="mt-2 w-full">
            <BookingWidget daySlots={daySlots} />
          </div>

          <p className="text-sm opacity-70">
            Nevyhovuje žádný termín?{" "}
            <a
              href="mailto:ahoj@martinpavlovsky.cz"
              className="underline underline-offset-4 hover:no-underline"
            >
              Napiš na e-mail
            </a>{" "}
            nebo{" "}
            <a
              href={TRAINER_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:no-underline"
            >
              na WhatsApp
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
