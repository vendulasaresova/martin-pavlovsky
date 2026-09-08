import Image from "next/image";
import {
  Activity,
  Apple,
  BadgeCheck,
  Dumbbell,
  HandHeart,
  MapPin,
  Video,
} from "lucide-react";

import { AvailabilityBadge } from "@/components/site/availability-badge";
import { NextLecture } from "@/components/site/next-lecture";
import { CtaBanner, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { Button } from "@/components/ui/button";
import { Tile } from "@/components/ui/tile";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";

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

export default async function Home() {
  const lectures = await getPublishedUpcomingLectures().catch((error) => {
    console.error("getPublishedUpcomingLectures failed:", error);
    return [];
  });

  return (
    <>
      {/* Hero */}
      <section className="border-b border-border/60">
        <div className="mx-auto grid w-full max-w-5xl gap-12 px-6 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <AvailabilityBadge accepting />
            <h1 className="text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl">
              Kompletní péče o tělo, která{" "}
              <span className="text-wine">dává smysl</span>.
            </h1>
            <p className="text-lg text-muted-foreground text-pretty">
              Ne jen pro sportovce — pro každého, komu na tom záleží. Výživa,
              trénink a masáže, co do sebe zapadají.
            </p>
            <SiteButton href="/rezervace">Domluvit konzultaci</SiteButton>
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
                  napříč výživou, tréninkem i masážemi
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
      <section className="bg-foreground text-background">
        <div className="mx-auto grid w-full max-w-5xl gap-x-8 gap-y-5 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {PROOF.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-start gap-3">
              <Icon
                className="mt-0.5 size-5 shrink-0 text-background"
                strokeWidth={1.5}
              />
              <span className="text-sm text-background/80 text-pretty">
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

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />

      {/* Upcoming lectures (only when there's at least one) */}
      {lectures.length > 0 && (
        <Section
          id="prednasky"
          eyebrow="Přednášky a workshopy"
          title="Nejbližší termíny."
          description="Kapacita bývá omezená — místo si drž včas."
        >
          <NextLecture lectures={lectures} />
        </Section>
      )}
    </>
  );
}
