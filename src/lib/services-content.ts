import { Apple, Dumbbell, HandHeart, type LucideIcon } from "lucide-react";

import { SERVICE_PRICING } from "@/lib/constants";

// Hardcoded, not DB-backed — service_types only carries what booking needs
// (price/duration/category), not the marketing copy below. Shared by the
// /sluzby overview grid and each /sluzby/[id] detail page, same split as
// lectures (getPublishedUpcomingLectures list vs getPublishedLectureById
// detail), just with the content living here instead of a table.
// tag is optional — a short badge next to the title (e.g. "Volitelné a
// zdarma" on /jak-to-probiha's intro call), only used where a step needs
// to stand out as not-quite-like-the-others.
export type ServiceStep = { title: string; body: string; tag?: string };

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
  // <title> / meta description for /sluzby/[id] — keyword + city for
  // Google, while `name` / `intro` stay the short on-page copy.
  seoTitle: string;
  seoDescription: string;
};

export const SERVICES_CONTENT: ServiceContent[] = [
  {
    id: "vyziva",
    icon: Apple,
    name: "Výživa",
    ...SERVICE_PRICING.vyziva,
    intro:
      "Jídlo si skládáš podle chuti. Žádné počítání kalorií, žádné odříkání.",
    steps: [
      {
        title: "Vyplníš anamnézu",
        body: "Podrobná anamnéza předem, ať konzultace jde rovnou k věci.",
      },
      {
        title: "Sejdeme se a změřím tě",
        body: "Online přes Google Meet, nebo osobně, k tomu měření složení těla na přístroji InBody v Brně-Modřicích.",
      },
      {
        title: "Dostaneš plán, ne jídelníček",
        body: "Rámec, podle kterého si jídlo skládáš sám, podle vlastní chuti. Žádné počítání kalorií, žádné odříkání.",
      },
      {
        title: "Zůstáváme v kontaktu",
        body: "Když něco neklape, napíšeš a doladíme to. Volitelně proberu i doplňky stravy, co dává smysl a co jsou vyhozené peníze.",
      },
    ],
    highlights: [
      "Jídlo si skládáš podle chuti, ne podle jídelníčku na každý den. Funguje i v restauraci nebo na cestách",
      "Žádné počítání kalorií, jen víš, co a proč jíš",
      "Konzultace online přes Google Meet, nebo osobně, když ti to víc sedí",
      "Poctivý pohled na doplňky stravy, řeknu ti, co dává smysl a co jsou vyhozené peníze",
      "Plán zůstává tvůj napořád, průběžně ho doladíme, když se změní práce, rodina nebo trénink",
    ],
    format: "Online (Google Meet) · InBody měření v Brně-Modřicích",
    detailFormat: "Online (Google Meet)",
    ctaLabel: "Chci výživový plán",
    seoTitle: "Výživový poradce Brno i online",
    seoDescription:
      "Výživový plán podle tvých dat a režimu. Konzultace online přes Google Meet, InBody měření v Brně. Žádné počítání kalorií, žádné odříkání.",
    sampleHref: "/ukazky/vyzivovy-plan.pdf",
  },
  {
    id: "trenink",
    icon: Dumbbell,
    name: "Trénink a pohyb",
    ...SERVICE_PRICING.trenink,
    intro:
      "Konkrétní a strukturovaný tréninkový plán šitý na míru, do posilovny i na doma. Vždycky víš nejen co dělat, ale i proč.",
    steps: [
      {
        title: "Probereme tvoje cíle",
        body: "Výchozí stav, zkušenosti, omezení a jestli chceš cvičit v posilovně, doma, nebo obojí.",
      },
      {
        title: "Dostaneš plán na míru",
        body: "Do pár dní, včetně vysvětlení principů, abys věděl nejen co dělat, ale i proč zrovna tohle a v tomhle pořadí.",
      },
      {
        title: "Trénuješ podle jasných instrukcí",
        body: "Plán funguje samostatně, a volitelně k tomu osobní tréninky v BlackField gym na náměstí SNP, nebo obojí dohromady.",
      },
    ],
    highlights: [
      "Začneme u toho, co chceš a kde jsi teď. Cíle, zkušenosti, omezení a tvůj reálný týden",
      "Osobní tréninky v BlackField gym na náměstí SNP, když chceš kontrolu přímo u sebe",
      "Plán na míru do posilovny nebo domů, s vysvětlením, proč zrovna tohle a v tomhle pořadí",
      "Naučím tě techniku, abys cvičil samostatně bez pochybností, že děláš něco špatně",
    ],
    format: "Trénink cca 70 min · úroveň od začátečníků po pokročilé · Brno",
    ctaLabel: "Chci tréninkový plán",
    seoTitle: "Osobní a kondiční trenér Brno",
    seoDescription:
      "Tréninkový plán na míru do posilovny i na doma a osobní tréninky v BlackField gym na náměstí SNP. Od začátečníků po pokročilé.",
    sampleHref: "/ukazky/treninkovy-plan.pdf",
    image: "/photo-hero-bench.jpg",
  },
  {
    id: "masaz",
    icon: HandHeart,
    name: "Masáže",
    ...SERVICE_PRICING.masaz,
    intro:
      "Sportovní a regenerační masáž. Tělo, které se dobře regeneruje, dostane z tréninku víc.",
    steps: [
      {
        title: "Domluvíme se telefonicky",
        body: "Termín i zaměření domluvíme telefonicky po objednávce.",
      },
      {
        title: "Na začátku probereme zdravotní stav",
        body: "A tvoje preference, ať se zaměřím na to, co tělo zrovna potřebuje.",
      },
      {
        title: "Masáž v centru Cesta integrity",
        body: "Plně vybavené centrum. Nic si nemusíš brát s sebou.",
      },
    ],
    highlights: [
      "Před masáží se ptám na zdravotní stav a tvoje preference, ne naslepo",
      "Zaměřím se na to, co tělo zrovna potřebuje",
      "Nemusíš být klient tréninku ani výživy. Přijde si každý, komu se má tělo ulevit",
    ],
    format: "Cesta integrity, Brno-Jundrov",
    ctaLabel: "Chci přijít na masáž",
    seoTitle: "Sportovní a regenerační masáže Brno",
    seoDescription:
      "Sportovní a regenerační masáž v Brně-Jundrově. Tělo, které se dobře regeneruje, dostane z tréninku víc.",
  },
];

export function getServiceContent(id: string): ServiceContent | null {
  return SERVICES_CONTENT.find((service) => service.id === id) ?? null;
}
