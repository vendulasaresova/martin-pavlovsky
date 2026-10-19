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
// `wide`: in the 4-photo collage, the photo that spans both small columns —
// its place in the array decides whether that row is on top or at the bottom.
export type CollagePhoto = { src: string; alt: string; position?: string; wide?: boolean };

export type ServiceStep = { title: string; body: string; tag?: string };


// Where the services accordion (components/site/services-accordion.tsx) is
// rendered — the homepage teaser or the full /sluzby overview. Same
// component and same content on both; per-page differences live in each
// service's `contextOverrides`, not in a second copy of the list.
export type ServicesListContext = "home" | "sluzby";

type ServiceContextOverride = Partial<
  Pick<ServiceContent, "intro" | "format" | "ctaLabel">
>;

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
  // Short "Co dostaneš" list in the /sluzby/[id] price card — what the price
  // actually buys, one line each.
  includes?: string[];
  format: string;
  // Shorter variant for the /sluzby/[id] booking card, when it differs.
  detailFormat?: string;
  ctaLabel: string;
  // Where the CTA goes — defaults to /rezervace (the free intro call). Only
  // masáž sets it: the one service a visitor can book directly, no intro
  // call first.
  bookingHref?: string;
  sampleHref?: string;
  image?: string;
  // Photo collage on the /sluzby/[id] booking section (takes the place of
  // `image` there) — 3 or 4 photos, the first is always the big tile; with 4,
  // mark one of the others `wide`.
  // `position` is the crop focus (CSS object-position) for tiles whose shape
  // differs a lot from the photo's.
  gallery?: CollagePhoto[];
  // Photo for the services accordion (homepage, /sluzby). Defaults to the
  // first gallery photo; set it when that photo's shape doesn't crop well to
  // the accordion's landscape tile.
  listPhoto?: CollagePhoto;
  // <title> / meta description for /sluzby/[id] — keyword + city for
  // Google, while `name` / `intro` stay the short on-page copy.
  seoTitle: string;
  seoDescription: string;
  // Content that differs between the homepage and /sluzby accordion, e.g.
  // { home: { intro: "kratší verze…" } } — anything not set falls back to
  // the shared fields above.
  contextOverrides?: Partial<Record<ServicesListContext, ServiceContextOverride>>;
};

export const SERVICES_CONTENT: ServiceContent[] = [
  {
    id: "vyziva",
    icon: Apple,
    name: "Výživa",
    ...SERVICE_PRICING.vyziva,
    intro:
      "Dostaneš plán spočítaný na míru: kolik jíst, v jakém poměru a jak si z toho poskládat jídla. Počítání nechej na mně. Ty si jídla skládáš podle chuti, doma, v restauraci i na cestách. Složení těla změříš na InBody, plán pak sedí přesně na tebe.",
    steps: [
      {
        title: "Vyplníš anamnézu",
        body: "Před konzultací ti pošlu online anamnézu. Vyplníš ji v klidu doma, zabere ti pár minut a zjistím z ní tvůj zdravotní stav, jídelní návyky, pohyb, spánek a co od spolupráce čekáš. Na konzultaci vše projdeme a půjdeme rovnou k věci.",
      },
      {
        title: "InBody měření a vstupní konzultace",
        body: "Nejdřív se změříš na přístroji InBody v Brně-Modřicích. Měření máš v ceně, termín si domluvíš přímo s InBody Brno. Změřit se můžeš i jinde, takové měření si ale platíš sám. Pak se sejdeme online přes Google Meet, nebo osobně.",
      },
      {
        title: "Dostaneš plán na míru",
        body: "Do pár dní ti připravím plán podle tvého cíle, výsledků měření a návyků. Porce i vzorová jídla máš spočítané, suroviny si ale můžeš měnit podle chuti. Plán najdeš v klientské zóně, v telefonu i na počítači. Žádné počítání kalorií, žádné odříkání.",
      },
      {
        title: "Pravidelné kontrolní konzultace",
        body: "Zhruba jednou za 3 týdny se sejdeme na kontrolní konzultaci, online, nebo osobně. Znovu se změříš na InBody a podle výsledků plán doladíme. Mezi konzultacemi jsem ti k dispozici na WhatsAppu, takže když něco neklape, stačí napsat.",
      },
    ],
    highlights: [
      "Plán stavím na datech z InBody měření, ne na odhadu",
      "Jídlo si skládáš podle chuti, doma, v restauraci i na cestách. Kalorie máš spočítané",
      "Během spolupráce mi můžeš napsat na WhatsApp",
      "Poctivý pohled na doplňky stravy, řeknu ti, co dává smysl a co jsou vyhozené peníze",
      "Plán zůstává tvůj napořád",
    ],
    format: "Online (Google Meet) nebo osobně · InBody měření v Brně-Modřicích",
    detailFormat: "Online (Google Meet) nebo osobně",
    ctaLabel: "Chci výživový plán",
    seoTitle: "Výživový poradce Brno i online",
    seoDescription:
      "Výživový plán podle tvých dat a režimu. Konzultace online přes Google Meet, InBody měření v Brně. Žádné počítání kalorií, žádné odříkání.",
    sampleHref: "/ukazky/vyzivovy-plan.pdf",
    includes: [
      "Plán na míru podle tvého cíle a běžného dne",
      "Denní příjem a poměr bílkovin, sacharidů a tuků",
      "Jídla dne s porcemi a vzorovými recepty",
      "Všechno v klientské zóně, v telefonu i na počítači",
      "Drobné úpravy plánu jsou v ceně",
    ],
    gallery: [
      {
        src: "/sluzby/vyziva/aplikace.jpg",
        alt: "Výživový plán v klientské zóně v telefonu, vedle misky s jídlem",
      },
      {
        src: "/sluzby/vyziva/priprava.jpg",
        alt: "Skládání jídla podle vlastní chuti z připravených surovin",
        wide: true,
      },
      {
        src: "/sluzby/vyziva/avokado.jpg",
        alt: "Krájení avokáda na prkénku, vedle granátové jablko a špenát",
      },
      {
        src: "/sluzby/vyziva/miska.jpg",
        alt: "Vyvážená miska s kuřecím masem, quinoou, batáty, vejcem a avokádem",
        position: "55% 50%",
      },
    ],
  },
  {
    id: "trenink",
    icon: Dumbbell,
    name: "Trénink a pohyb",
    ...SERVICE_PRICING.trenink,
    intro:
      "Konkrétní a strukturovaný tréninkový plán šitý na míru, do posilovny i na doma. Vždycky víš nejen co dělat, ale i proč. Plán funguje samostatně, a když chceš kontrolu přímo u sebe, přidáme osobní tréninky v BlackField gym na náměstí SNP.",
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
    format: "Trénink cca 75 min · úroveň od začátečníků po pokročilé · Brno",
    detailFormat: "Úroveň od začátečníků po pokročilé · Brno",
    ctaLabel: "Chci tréninkový plán",
    seoTitle: "Osobní a kondiční trenér Brno",
    seoDescription:
      "Tréninkový plán na míru do posilovny i na doma a osobní tréninky v BlackField gym na náměstí SNP. Od začátečníků po pokročilé.",
    sampleHref: "/ukazky/treninkovy-plan.pdf",
    image: "/photo-hero-bench.jpg",
    includes: [
      "Plán na míru do posilovny nebo na doma",
      "Vysvětlení principů, abys věděl, proč zrovna tohle",
      "Plán v klientské zóně, v telefonu i na počítači",
      "Volitelně osobní tréninky v BlackField gym na náměstí SNP",
    ],
    listPhoto: {
      src: "/sluzby/trenink/telefon-plan-sirka.jpg",
      alt: "Tréninkový plán v klientské zóně v telefonu, v posilovně nad podložkou s kettlebellem",
      // keeps the whole phone in frame even if the tile ends up wider than 4:3
      position: "50% 18%",
    },
    gallery: [
      {
        src: "/sluzby/trenink/telefon-plan.jpg",
        alt: "Tréninkový plán v klientské zóně v telefonu, v posilovně nad podložkou s kettlebellem",
        position: "50% 20%",
      },
      {
        src: "/photo-hero-bench.jpg",
        alt: "Martin Pavlovský při tlaku s jednoručkami na lavici",
        position: "50% 40%",
      },
      {
        src: "/sluzby/trenink/cinky.jpg",
        alt: "Martin Pavlovský u stojanu s jednoručkami v BlackField gym",
      },
      {
        src: "/sluzby/trenink/trener-tmavsi.jpg",
        alt: "Trenér jistí klientku při dřepu s osou v posilovně",
        wide: true,
      },
    ],
  },
  {
    id: "masaz",
    icon: HandHeart,
    name: "Masáže",
    ...SERVICE_PRICING.masaz,
    intro:
      "Klasická a sportovní masáž. Tělo, které se dobře regeneruje, dostane z tréninku víc. Na začátku probereme zdravotní stav a tvoje preference, ať se zaměřím na to, co tělo zrovna potřebuje. Nemusíš být klient tréninku ani výživy.",
    steps: [
      {
        title: "Vybereš si termín",
        body: "Délku i volný termín si vybereš v rezervaci. Když tam zrovna nic není, zarezervuj si krátké úvodní setkání a termín najdeme spolu.",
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
      "Nemusíš být klient tréninku ani výživy. Přijít může každý, komu se potřebuje ulevit",
    ],
    format: "Cesta integrity, Brno-Jundrov",
    ctaLabel: "Chci přijít na masáž",
    bookingHref: "/rezervace?sluzba=masaz",
    seoTitle: "Klasické a sportovní masáže Brno",
    seoDescription:
      "Klasická a sportovní masáž v Brně-Jundrově. Tělo, které se dobře regeneruje, dostane z tréninku víc.",
    includes: [
      "Vstupní rozbor zdravotního stavu a tvých preferencí",
      "Masáž zaměřená na to, co tělo zrovna potřebuje",
      "Plně vybavené centrum Cesta integrity, nic si nemusíš brát s sebou",
      "Délka podle potřeby: 30, 60 nebo 90 minut",
    ],
  },
];

// Shared fields with the given page's overrides applied on top.
export function resolveServiceContent(
  service: ServiceContent,
  context: ServicesListContext
): ServiceContent {
  return { ...service, ...service.contextOverrides?.[context] };
}

export function getServiceContent(id: string): ServiceContent | null {
  return SERVICES_CONTENT.find((service) => service.id === id) ?? null;
}
