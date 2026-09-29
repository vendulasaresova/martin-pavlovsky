import Image from "next/image";
import {
  Apple,
  ChevronRight,
  Dumbbell,
  HandHeart,
  LineChart,
  MessageCircle,
  Scale,
  Smartphone,
  Star,
} from "lucide-react";

import { NextLecture } from "@/components/site/next-lecture";
import { CtaBanner, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { Button } from "@/components/ui/button";
import { Tile } from "@/components/ui/tile";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { HERO_SOCIAL_PROOF, TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { getPublishedUpcomingLectures } from "@/lib/db/queries/lectures";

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
        <div className="mx-auto grid w-full max-w-5xl gap-12 px-6 pt-12 pb-16 sm:pb-20 md:pt-16 lg:grid-cols-2 lg:gap-16 lg:pt-20">
          <div className="flex flex-col items-start">
            <div className="flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-2">
              <div className="flex -space-x-1.5">
                {HERO_SOCIAL_PROOF.avatars.map((src) => (
                  <span
                    key={src}
                    className="relative size-6 overflow-hidden rounded-full ring-2 ring-secondary"
                  >
                    <Image src={src} alt="" fill sizes="24px" className="object-cover" />
                  </span>
                ))}
              </div>
              <span className="text-xs whitespace-nowrap text-muted-foreground">
                {HERO_SOCIAL_PROOF.clientsLabel}
              </span>
              <span className="h-4 w-px shrink-0 bg-border" />
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-3 fill-wine text-wine" />
                ))}
              </div>
            </div>
            <h1 className="mt-6 text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl">
              Kompletní péče o tělo, která{" "}
              <span className="text-wine">dává smysl</span>.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground text-pretty">
              Ne jen pro sportovce — pro každého, komu na tom záleží. Výživa,
              trénink a masáže, co do sebe zapadají.
            </p>
            <SiteButton href="/rezervace" className="mt-10">
              Domluvit úvodní setkání
            </SiteButton>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div className="relative aspect-[4/5] max-h-[70vh] w-full overflow-hidden rounded-4xl ring-1 ring-foreground/10">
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
        <div className="mx-auto grid w-full max-w-5xl gap-x-8 gap-y-8 px-6 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-4">
          {PROOF.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex flex-col gap-2">
              <Icon className="size-5 shrink-0 text-background/70" strokeWidth={1.5} />
              <h3 className="font-medium text-background">{title}</h3>
              <p className="text-sm text-background/70 text-pretty">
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
        description="Začni u jednoho, přiber další, když dává smysl — nebo je propoj."
        action={
          <SiteButton href="/sluzby" variant="ghost">
            Všechny služby podrobně
            <ChevronRight className="size-4" />
          </SiteButton>
        }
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
      </Section>

      <CtaBanner secondaryLabel="Časté dotazy" secondaryHref="/caste-dotazy" />

      {/* Upcoming lectures (only when there's at least one) — owns its own
          Section so the "show more" toggle can live in the header action
          slot, same top-right spot the services button uses. */}
      <NextLecture lectures={lectures} />
    </>
  );
}
