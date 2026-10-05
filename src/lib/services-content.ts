import { Apple, Dumbbell, HandHeart, type LucideIcon } from "lucide-react";

import { SERVICE_PRICING } from "@/lib/constants";

// Hardcoded, not DB-backed — service_types only carries what booking needs
// (price/duration/category), not the marketing copy below. Shared by the
// /sluzby overview grid and each /sluzby/[id] detail page, same split as
// lectures (getPublishedUpcomingLectures list vs getPublishedLectureById
// detail), just with the content living here instead of a table.
export type ServiceStep = { title: string; body: string };

export type ServiceContent = {
  id: string;
  icon: LucideIcon;
  name: string;
  price: string;
  unit: string;
  intro: string;
  // What actually happens, in order — replaces a flat "co je součástí"
  // bullet list (see /jak-to-probiha's own numbered STEPS) so a visitor
  // gets a concrete walk-through ("first you fill in a questionnaire, then
  // we measure you...") instead of an abstract feature list that reads the
  // same for every trainer's site.
  steps: ServiceStep[];
  highlights: string[];
  format: string;
  // Shorter variant for the /sluzby/[id] booking card, when it differs.
  detailFormat?: string;
  ctaLabel: string;
  sampleHref?: string;
  image?: string;
  // Client-zone screenshot shown on the /sluzby/[id] detail page.
  appScreenshot?: { src: string; alt: string };
};

export const SERVICES_CONTENT: ServiceContent[] = [
  {
    id: "vyziva",
    icon: Apple,
    name: "Výživa",
    ...SERVICE_PRICING.vyziva,
    intro:
      "Výživový plán funguje jako systém, ne seznam receptů. Pochopíš principy a jídlo si pak skládáš podle vlastní chuti — žádné vážení, žádné odříkání.",
    steps: [
      {
        title: "Pošleš mi dotazník",
        body: "O tom, jak teď jíš, co řešíš a jak vypadá tvůj běžný den — konzultace pak jde rovnou k věci, ne k vyplňování formulářů.",
      },
      {
        title: "Sejdeme se a změřím tě",
        body: "Online přes Google Meet, nebo osobně — k tomu měření složení těla na přístroji InBody v Brně-Modřicích.",
      },
      {
        title: "Dostaneš plán, ne jídelníček",
        body: "Sadu jasných pravidel, podle kterých si jídlo skládáš sám, podle vlastní chuti — žádné vážení gramů, žádné odříkání.",
      },
      {
        title: "Zůstáváme v kontaktu",
        body: "Když něco neklape, napíšeš a doladíme to. Volitelně proberu i doplňky stravy — co dává smysl a co jsou vyhozené peníze.",
      },
    ],
    highlights: [
      "Plán jako sada pravidel, ne jídelníček na každý den — funguje i v restauraci nebo na cestách",
      "Žádné vážení gramů a žádné odříkání, jídlo si skládáš podle vlastní chuti",
      "Konzultace online přes Google Meet, nebo osobně, když ti to víc sedí",
      "Poctivý pohled na doplňky stravy — řeknu ti, co dává smysl a co jsou vyhozené peníze",
      "Plán zůstává tvůj napořád, průběžně ho doladíme, když se změní práce, rodina nebo trénink",
    ],
    format: "Online (Google Meet) · InBody měření v Brně-Modřicích",
    detailFormat: "Online (Google Meet)",
    ctaLabel: "Chci výživový plán",
    sampleHref: "/ukazky/vyzivovy-plan.pdf",
    appScreenshot: {
      src: "/klientska-zona-mereni.png",
      alt: "Měření v klientské zóně — grafy hmotnosti, tělesného složení a podílu tuku",
    },
  },
  {
    id: "trenink",
    icon: Dumbbell,
    name: "Trénink a pohyb",
    ...SERVICE_PRICING.trenink,
    intro:
      "Konkrétní a strukturovaný tréninkový plán šitý na míru — do posilovny i na doma. Vždycky víš nejen co dělat, ale i proč.",
    steps: [
      {
        title: "Probereme tvoje cíle",
        body: "Výchozí stav, zkušenosti, omezení — a jestli chceš cvičit v posilovně, doma, nebo obojí.",
      },
      {
        title: "Dostaneš plán na míru",
        body: "Do pár dní, včetně vysvětlení principů — abys věděl nejen co dělat, ale i proč zrovna tohle a v tomhle pořadí.",
      },
      {
        title: "Trénuješ podle jasných instrukcí",
        body: "Plán funguje samostatně — a volitelně k tomu osobní tréninky v BlackField gym na náměstí SNP, nebo obojí dohromady.",
      },
    ],
    highlights: [
      "Začneme u toho, co chceš a kde jsi teď — cíle, zkušenosti, omezení a tvůj reálný týden",
      "Osobní tréninky v BlackField gym na náměstí SNP, když chceš kontrolu přímo u sebe",
      "Plán na míru do posilovny nebo domů, s vysvětlením, proč zrovna tohle a v tomhle pořadí",
      "Naučím tě techniku, abys cvičil samostatně bez pochybností, že děláš něco špatně",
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
    ...SERVICE_PRICING.masaz,
    intro:
      "Sportovní a regenerační masáž jako součást systému — tělo, které se dobře regeneruje, líp trénuje a líp funguje.",
    steps: [
      {
        title: "Domluvíme se telefonicky",
        body: "Termín i zaměření — řekneš, co tě trápí nebo kde to táhne, ať vím, na co se předem připravit.",
      },
      {
        title: "Na začátku probereme zdravotní stav",
        body: "A tvoje preference, ať se cíleně zaměřím na to, co teď tělo potřebuje nejvíc.",
      },
      {
        title: "Cílená práce, žádná odbytá hodina",
        body: "Sportovní i regenerační masáž v plně vybaveném centru Cesta integrity — nic s sebou nepotřebuješ.",
      },
    ],
    highlights: [
      "Před masáží se ptám na zdravotní stav a tvoje preference, ne naslepo",
      "Cílená práce podle toho, co tělo teď potřebuje — sport, regenerace, nebo obojí",
      "Nemusíš být klient tréninku ani výživy — přijde si každý, komu se má tělo ulevit",
    ],
    format: "Cesta integrity, Brno-Jundrov",
    ctaLabel: "Chci přijít na masáž",
  },
];

export function getServiceContent(id: string): ServiceContent | null {
  return SERVICES_CONTENT.find((service) => service.id === id) ?? null;
}
