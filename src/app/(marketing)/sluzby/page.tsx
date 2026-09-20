import type { Metadata } from "next";
import Image from "next/image";
import { Apple, Dumbbell, HandHeart, type LucideIcon } from "lucide-react";

import { CtaBanner, FeatureList, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { SERVICE_PRICING } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Služby",
  description:
    "Výživa, trénink a masáže — co každá služba obsahuje, kde probíhá a v jakém formátu.",
};

type Service = {
  id: string;
  icon: LucideIcon;
  name: string;
  tagline: string;
  price: string;
  unit: string;
  intro: string;
  includes: string[];
  format: string;
  ctaLabel: string;
  sampleHref?: string;
  image: string;
};

const SERVICES: Service[] = [
  {
    id: "vyziva",
    icon: Apple,
    name: "Výživa",
    tagline: "Online program",
    ...SERVICE_PRICING.vyziva,
    intro:
      "Výživový plán funguje jako systém, ne seznam receptů. Pochopíš principy a jídlo si pak skládáš podle vlastní chuti — žádné vážení, žádné odříkání.",
    includes: [
      "Podrobný dotazník předem — konzultace pak jde rovnou k věci",
      "Konzultace online přes Google Meet, osobně po domluvě",
      "Měření složení těla na přístroji InBody",
      "Plán jako sada jasných pravidel, ne jídelníček na den",
      "Volitelně: analýza doplňků stravy — co dává smysl a co jsou vyhozené peníze",
    ],
    format: "Online (Google Meet) · InBody měření v Brně-Modřicích",
    ctaLabel: "Chci výživový plán",
    sampleHref: "/ukazky/vyzivovy-plan.pdf",
    image: "/photo-lunge.jpg",
  },
  {
    id: "trenink",
    icon: Dumbbell,
    name: "Trénink a pohyb",
    tagline: "Plán, volitelně i osobky",
    ...SERVICE_PRICING.trenink,
    intro:
      "Konkrétní a strukturovaný tréninkový plán šitý na míru — do posilovny i na doma. Vždycky víš nejen co dělat, ale i proč.",
    includes: [
      "Úvodní konzultace: cíle, výchozí stav, zkušenosti, omezení",
      "Plán do posilovny i domů, včetně základních principů",
      "Funguje samostatně — trénuješ sám podle jasných instrukcí",
      "Volitelně osobní tréninky v BlackField gym na náměstí SNP",
      "Plán i osobní tréninky dohromady, když chceš obojí",
    ],
    format: "Trénink 60 min · úroveň od začátečníků po pokročilé · Brno",
    ctaLabel: "Chci tréninkový plán",
    sampleHref: "/ukazky/treninkovy-plan.pdf",
    image: "/photo-hero-bench.jpg",
  },
  {
    id: "masaz",
    icon: HandHeart,
    name: "Masáže",
    tagline: "Jednotlivá sezení",
    ...SERVICE_PRICING.masaz,
    intro:
      "Sportovní a regenerační masáž jako součást systému — tělo, které se dobře regeneruje, líp trénuje a líp funguje.",
    includes: [
      "Plně vybavené prostředí centra Cesta integrity, nic s sebou",
      "Termín i zaměření domluvíme telefonicky po objednávce",
      "Na začátku probereme zdravotní stav a preference",
      "Cílená práce podle toho, co tělo právě potřebuje",
    ],
    format: "60 nebo 90 min · Cesta integrity, Brno-Jundrov",
    ctaLabel: "Chci přijít na masáž",
    image: "/photo-trainer.jpg",
  },
];

function ServiceBlock({ service, index }: { service: Service; index: number }) {
  const Icon = service.icon;
  const imageFirst = index % 2 === 1;

  return (
    <Section
      id={service.id}
      eyebrow={service.tagline}
      title={service.name}
      className={index % 2 === 1 ? "bg-muted/40" : undefined}
    >
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div
          className={cn(
            "relative aspect-[4/3] overflow-hidden rounded-4xl ring-1 ring-foreground/10",
            imageFirst ? "lg:order-1" : "lg:order-2"
          )}
        >
          <Image
            src={service.image}
            alt={service.name}
            fill
            sizes="(min-width: 1024px) 45vw, 90vw"
            className="object-cover"
          />
          {/* Floating price chip — same "photo + frosted card anchored to an
              edge" treatment as the homepage hero photo and /o-mne, so this
              page reads as the same site instead of a bolted-on template. */}
          <div className="absolute inset-x-6 bottom-6 flex items-center gap-3 rounded-2xl border border-foreground/10 bg-background/70 p-4 backdrop-blur-md">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-wine text-wine-foreground">
              <Icon className="size-5" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm font-medium">{service.price}</p>
              <p className="text-xs text-muted-foreground">{service.unit}</p>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "flex flex-col gap-4",
            imageFirst ? "lg:order-2" : "lg:order-1"
          )}
        >
          <p className="text-lg text-muted-foreground text-pretty">
            {service.intro}
          </p>

          <FeatureList items={service.includes} className="text-sm" />

          <p className="mt-1 text-sm font-medium text-foreground">
            {service.format}
          </p>

          <div className="mt-2 flex flex-wrap gap-3">
            <SiteButton href="/rezervace">{service.ctaLabel}</SiteButton>
            {service.sampleHref && (
              <SiteButton href={service.sampleHref} variant="outline" external>
                Stáhnout ukázku
              </SiteButton>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Služby"
        title="Výživa, trénink, masáže."
        lead="Tři služby, jeden přístup: nejdřív pochopit, co potřebuješ, pak podle toho postavit plán. Můžeš využít jednu, nebo je propojit."
      >
        <SiteButton href="/rezervace">Domluvit úvodní setkání</SiteButton>
        <SiteButton href="/cenik" variant="ghost">
          Ceník
        </SiteButton>
      </PageHero>

      {SERVICES.map((service, index) => (
        <ServiceBlock key={service.id} service={service} index={index} />
      ))}

      <CtaBanner secondaryLabel="Jak to probíhá" secondaryHref="/jak-to-probiha" />
    </>
  );
}
