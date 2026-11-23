import { Apple, Bandage, Dumbbell, HandHeart, type LucideIcon } from "lucide-react";

import { SERVICE_PRICING } from "@/lib/constants";
import { formatPrice } from "@/lib/price";
import type { OrderGroupId } from "@/lib/public-order-map";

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

// Everything a service offers, for the "Co nabízím" mosaic on /sluzby/[id]
// (Martin, 2026-10: the whole offering, not one product), in display order
// — offers and photo tiles interleaved. One offer is `featured`: a wide
// card with its own photo, the service's main thing. Variants (packages,
// the plan with a dietary restriction) are rows inside a card rather than
// cards of their own, so the mosaic stays short. Prices mirror /cenik.
export type ServiceOfferItem = {
  kind: "offer";
  name: string;
  price: string;
  unit?: string;
  description: string;
  // Extra price lines inside the card ("10 tréninků · 6 300 Kč").
  // orderLabel overrides `label` just for the order sheet's variant select
  // (service-offers.tsx's orderOptions) — a card already titled "Nutriční
  // plán" only needs "S výživovým omezením" in its own plain price list,
  // but the select has no such title alongside it to borrow context from.
  variants?: { label: string; price: string; orderLabel?: string }[];
  // Ordered as one of a group of sibling services (ORDER_GROUPS in
  // public-order-map.ts): the sheet offers all of them with this card's
  // own service preselected — the massages, 30 / 60 / 90 min.
  orderGroup?: OrderGroupId;
  // How the card's own headline price is called in the order sheet's
  // variant select, next to the variants ("1 konzultace" beside
  // "3 konzultace"…) — only needed on a card that has variants.
  orderLabel?: string;
  includes?: string[];
  featured?: boolean;
  photo?: CollagePhoto;
  // A sample PDF in public/ (shown only once the file exists, see the page).
  sampleHref?: string;
  // An app screenshot at the top of a regular (non-featured) card.
  screenshot?: CollagePhoto;
  // A regular card over two columns: text left, price lines right.
  wide?: boolean;
  // Featured card over two rows, the other offers stacked beside it.
  tall?: boolean;
  // "Jak to probíhá" for this one offer, in a drawer behind the card's
  // icon button (Martin, 2026-10: instead of one steps section per page).
  howItWorks?: ServiceStep[];
};
export type ServicePhotoItem = { kind: "photo"; photo: CollagePhoto; wide?: boolean };
export type ServiceCatalogItem = ServiceOfferItem | ServicePhotoItem;


// The "Balíček Výživa" card's own price text (and its "S výživovým
// omezením" variant row) would otherwise hardcode a price here, same as
// /cenik's old text did — this makes it live instead, from the same
// admin-editable service_packages rows (0097 migration), so the headline
// number on a card can never drift from what clicking "Objednat" actually
// charges. Shared by /sluzby/[id] and /client/objednat — same catalog,
// same live price, in both places it's shown.
export function withLiveBundlePrices(
  catalog: ServiceCatalogItem[],
  packages: { bundledPlanServiceName: string | null; priceCents: number }[]
): ServiceCatalogItem[] {
  const bundlePrice = packages.find(
    (pkg) => pkg.bundledPlanServiceName === "Nutriční plán"
  )?.priceCents;
  const bundleOmezeniPrice = packages.find(
    (pkg) => pkg.bundledPlanServiceName === "Nutriční plán s výživovým omezením"
  )?.priceCents;

  return catalog.map((item) => {
    if (item.kind !== "offer" || item.name !== "Balíček Výživa") return item;
    return {
      ...item,
      price: bundlePrice != null ? formatPrice(bundlePrice) : item.price,
      variants: item.variants?.map((variant) =>
        variant.label === "S výživovým omezením" && bundleOmezeniPrice != null
          ? { ...variant, price: formatPrice(bundleOmezeniPrice) }
          : variant
      ),
    };
  });
}


// Where the services accordion (components/site/services-accordion.tsx) is
// rendered — the homepage teaser or the full /sluzby overview. Same
// component and same content on both; per-page differences live in each
// service's `contextOverrides`, not in a second copy of the list.
export type ServicesListContext = "home" | "sluzby";

type ServiceContextOverride = Partial<
  Pick<ServiceContent, "intro" | "format" | "ctaLabel" | "price" | "unit" | "pillarOffers">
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
  highlights: string[];
  // Short "Co dostaneš" list in the /sluzby/[id] price card — what the price
  // actually buys, one line each.
  includes?: string[];
  catalog?: ServiceCatalogItem[];
  format: string;
  // Shorter variant for the /sluzby/[id] booking card, when it differs.
  detailFormat?: string;
  ctaLabel: string;
  // "Co nabízím" checklist in the services accordion: what the whole pillar
  // covers (set via listOverview), while the concrete products and prices
  // live on /sluzby/[id].
  pillarOffers?: string[];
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
  // The pillar overview the services accordion shows on both the homepage
  // and /sluzby: a general intro, the "Co nabízím" list and an "od" price,
  // instead of the detail page's single-product intro and price.
  listOverview?: ServiceContextOverride;
  // The services overview (/sluzby in full, the homepage shortened): what a
  // visitor wants to know first, i.e. is this for me, what do I get out of
  // it and how can I start. Built from OfferCard, see services-overview.tsx.
  overview?: ServiceOverview;
};

export type ServiceOverview = {
  // What the service actually is, in one or two plain sentences, under the
  // service name on the /sluzby card.
  summary: string;
  // Two sentences under the title on the homepage card.
  teaser: string;
  forWhom: string[];
  gains: string[];
  // The photo beside the card on /sluzby; defaults to listPhoto, then the
  // first gallery photo.
  photo?: CollagePhoto;
  // The photo on top of the card on the homepage, in a wide, low frame;
  // defaults to listPhoto, then the first gallery photo.
  cardPhoto?: CollagePhoto;
  place: string;
};

// Shared "Jak to probíhá" steps of the výživa offers (Martin's wording).
const STEP_ANAMNEZA: ServiceStep = {
  title: "Vyplníš vstupní anamnézu",
  body: "Před konzultací ti pošlu online vstupní anamnézu. Vyplníš ji v klidu doma, zabere ti pár minut a zjistím z ní tvůj zdravotní stav, jídelní návyky, pohyb, spánek a co od spolupráce čekáš. Na konzultaci vše projdeme a půjdeme rovnou k věci.",
};
const STEP_VSTUPNI: ServiceStep = {
  title: "InBody měření a konzultace",
  body: "Nejdřív se změříš na přístroji InBody v Brně-Modřicích. Měření máš v ceně, termín si domluvíš přímo s InBody Brno. Změřit se můžeš i jinde, takové měření si ale platíš sám. Pak se sejdeme online přes Google Meet, nebo osobně.",
};
const STEP_PLAN: ServiceStep = {
  title: "Dostaneš svůj plán",
  body: "Do pár dní ti připravím plán podle tvého cíle, výsledků měření a návyků. Porce i vzorová jídla máš spočítané, suroviny si ale můžeš měnit podle chuti. Plán najdeš v klientské zóně, v telefonu i na počítači. Žádné počítání kalorií, žádné odříkání.",
};
const STEP_KONTROLY: ServiceStep = {
  title: "Pravidelné konzultace",
  body: "Zhruba jednou za 3 týdny se sejdeme na konzultaci, online, nebo osobně. Znovu se změříš na InBody a podle výsledků plán doladíme. Mezi konzultacemi jsem ti k dispozici na WhatsAppu, takže když něco neklape, stačí napsat.",
};

export const SERVICES_CONTENT: ServiceContent[] = [
  {
    id: "vyziva",
    icon: Apple,
    name: "Výživa",
    ...SERVICE_PRICING.vyziva,
    intro:
      "Žádné zázračné diety, žádné pilulky. Výživa u mě znamená plán postavený na tvém reálném měření z InBody. Je to plán, který sedí na tvůj režim doma, v práci i na cestách. Jíš normálně, bez hladovění a bez výčitek.",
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
    listOverview: {
      intro:
        "Pomůžu ti nastavit stravování, které sedí tvému cíli i běžnému dni. Od plánu na míru po dlouhodobou spolupráci s pravidelnými kontrolami.",
      pillarOffers: [
        "Nutriční plán na míru",
        "Konzultace",
        "Balíček Výživa",
      ],
      price: "500 Kč",
      unit: "/ konzultace",
    },
    overview: {
      summary:
        "Výživový plán na míru a pravidelné konzultace. Postavený podle tvého měření na InBody, bez počítání kalorií.",
      teaser:
        "Žádné zázračné diety ani počítání kalorií. Plán postavím podle tvého měření na InBody a tvého režimu, takže ho zvládneš držet i v rušném týdnu.",
      forWhom: [
        "Diety ti vydržely pár týdnů a pak se všechno vrátilo.",
        "Nechceš počítat kalorie ani se vzdávat jídla, které máš rád.",
        "Sportuješ a chceš, aby ti jídlo pomáhalo s výkonem.",
      ],
      gains: [
        "Plán podle tvého měření na InBody, ne podle tabulky.",
        "Jídlo si skládáš podle chuti. Žádné počítání kalorií, žádné odříkání.",
        "Na WhatsAppu se mě můžeš zeptat, kdykoli něco neklape.",
      ],
      place: "Online, nebo osobně · InBody měření v Brně-Modřicích",
    },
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
    catalog: [
      {
        kind: "offer",
        featured: true,
        name: "Balíček Výživa",
        tall: true,
        howItWorks: [STEP_ANAMNEZA, STEP_VSTUPNI, STEP_PLAN, STEP_KONTROLY],
        price: "5 230 Kč",
        description:
          "Úvodní konzultace, plán na míru a pět dalších konzultací. Zhruba tři a půl měsíce, během kterých plán ladíme podle toho, jak tělo reaguje.",
        includes: [
          "6 konzultací celkem: úvodní a pět dalších",
          "InBody měření v ceně každé konzultace",
          "Plán postavený na tvých číslech, ne na odhadu",
          "Kontrola zhruba jednou za tři týdny",
          "O 760 Kč levněji než při platbě zvlášť",
        ],
        variants: [
          {
            label: "S výživovým omezením",
            orderLabel: "Balíček Výživa s výživovým omezením",
            price: "5 730 Kč",
          },
        ],
        photo: {
          src: "/sluzby/vyziva/aplikace.jpg",
          alt: "Výživový plán v klientské zóně v telefonu, vedle misky s jídlem",
        },
      },
      {
        kind: "offer",
        name: "Nutriční plán",
        howItWorks: [
          STEP_ANAMNEZA,
          STEP_VSTUPNI,
          STEP_PLAN,
          {
            title: "Plán zůstává tvůj",
            body: "Plán máš v klientské zóně napořád. Drobné úpravy jsou v ceně, takže když ti něco nesedí, napiš mi.",
          },
        ],
        price: "2 990 Kč",
        unit: "+ konzultace 500 Kč",
        description: "Plán na míru podle tvého cíle, výsledků měření a návyků. Zůstává tvůj napořád.",
        variants: [
          {
            label: "S výživovým omezením",
            orderLabel: "Nutriční plán s výživovým omezením",
            price: "3 490 Kč",
          },
        ],
        sampleHref: "/ukazky/vyzivovy-plan.pdf",
      },
      {
        kind: "photo",
        photo: {
          src: "/sluzby/vyziva/priprava.jpg",
          alt: "Skládání jídla podle vlastní chuti z připravených surovin",
        },
      },
      {
        kind: "photo",
        photo: {
          src: "/sluzby/vyziva/miska.jpg",
          alt: "Hotová miska s kuřecím masem, quinoou, batáty a vejcem",
        },
      },
      {
        kind: "offer",
        wide: true,
        name: "Konzultace",
        howItWorks: [
          {
            title: "Změříš se na InBody",
            body: "Na přístroji InBody v Brně-Modřicích, před každou konzultací. Měření máš v ceně, termín si domluvíš přímo s InBody Brno. Změřit se můžeš i jinde, takové měření si ale platíš sám.",
          },
          {
            title: "Sejdeme se na 30 minut",
            body: "Online přes Google Meet, nebo osobně. Poprvé projdeme anamnézu, výsledky měření a řekneme si, kam chceš dojít. Při dalších konzultacích projdeme, jak ti plán v běžném týdnu sedí, a podle výsledků ho doladím.",
          },
        ],
        price: "500 Kč",
        unit: "30 min",
        description: "InBody měření v ceně. První konzultace nastaví směr podle anamnézy, další ho průběžně ladí.",
        orderLabel: "1 konzultace",
        variants: [
          { label: "3 konzultace", price: "1 400 Kč" },
          { label: "5 konzultací", price: "2 250 Kč" },
          { label: "10 konzultací", price: "4 250 Kč" },
        ],
      },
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
      "Žádné náhodné cvičení, žádné univerzální programy. Trénovat můžeš se mnou v BlackField gym na náměstí SNP, kde každý trénink navazuje na ten předchozí. Nebo můžeš cvičit sám podle plánu, který ti nachystám podle tvých zkušeností a cílů. V obou případech víš, jak správně provést daný cvik.",
    highlights: [
      "Začneme u toho, co chceš a kde jsi teď. Cíle, zkušenosti, omezení a tvůj reálný týden",
      "Osobní tréninky v BlackField gym na náměstí SNP, když chceš mít každý cvik pod kontrolou",
      "Plán na míru do posilovny nebo domů: cviky, série, zaměření a technika provedení",
      "Naučím tě techniku, abys cvičil samostatně bez pochybností, že děláš něco špatně",
    ],
    format: "Trénink cca 75 min · úroveň od začátečníků po pokročilé · Brno",
    detailFormat: "Úroveň od začátečníků po pokročilé · Brno",
    ctaLabel: "Chci trénovat s tebou",
    listOverview: {
      intro:
        "Trénink, který dává smysl a navazuje. Trénuj se mnou v gymu, nebo sám podle plánu na míru, v posilovně i doma.",
      pillarOffers: ["Osobní trénink", "Tréninkový plán", "Balíčky tréninků"],
      unit: "/ trénink",
    },
    overview: {
      summary:
        "Osobní trénink se mnou v BlackField gym, nebo tréninkový plán na míru, podle kterého trénuješ sám.",
      teaser:
        "Žádné náhodné cvičení. Každý trénink navazuje na ten předchozí, technika sedí a pokrok vidíš v aplikaci. Se mnou v gymu, nebo sám podle plánu.",
      forWhom: [
        "Chodíš do posilovny, ale nevíš, jestli děláš správné věci.",
        "Začínáš a chceš se to naučit pořádně a bezpečně.",
        "Máš vlastní cíl, třeba sílu, postavu nebo výkon ve sportu.",
      ],
      gains: [
        "Každý trénink navazuje na ten předchozí, žádné náhodné cviky.",
        "Technika, která tě nebude bolet.",
        "Pokrok vidíš v aplikaci, týden po týdnu.",
      ],
      photo: {
        src: "/photo-hero-bench.jpg",
        alt: "Martin Pavlovský při tlaku s jednoručkami na lavici",
        // The whole person in frame, from the dumbbells to the shoes.
        position: "55% 70%",
      },
      cardPhoto: {
        src: "/photo-hero-bench.jpg",
        alt: "Martin Pavlovský při tlaku s jednoručkami na lavici",
        // The low frame can't hold the whole person: keep the dumbbells and
        // the press in view.
        position: "50% 45%",
      },
      place: "BlackField gym, náměstí SNP, Brno",
    },
    seoTitle: "Osobní a kondiční trenér Brno",
    seoDescription:
      "Tréninkový plán na míru do posilovny i na doma a osobní tréninky v BlackField gym na náměstí SNP. Od začátečníků po pokročilé.",
    sampleHref: "/ukazky/treninkovy-plan.pdf",
    image: "/photo-hero-bench.jpg",
    includes: [
      "Trénink 1:1, 75 minut v BlackField gym",
      "Tréninky na sebe navazují, žádné náhodné cvičení",
      "Každý cvik máš pod kontrolou",
      "Když chceš cvičit i sám, tréninkový plán na míru",
    ],
    listPhoto: {
      src: "/sluzby/trenink/telefon-plan-sirka.jpg",
      alt: "Tréninkový plán v klientské zóně v telefonu, v posilovně nad podložkou s kettlebellem",
      // keeps the whole phone in frame even if the tile ends up wider than 4:3
      position: "50% 18%",
    },
    catalog: [
      {
        kind: "offer",
        featured: true,
        name: "Osobní trénink",
        howItWorks: [
          {
            title: "Probereme tvoje cíle",
            body: "Na úvodním setkání si řekneme, kde jsi teď, co chceš a jaké máš zkušenosti a omezení.",
          },
          {
            title: "Trénujeme v BlackField gym",
            body: "Na náměstí SNP, zhruba 75 minut. Každý cvik máš pod kontrolou a techniku tě naučím tak, abys věděl, co děláš.",
          },
          {
            title: "Tréninky na sebe navazují",
            body: "Každý další trénink stavím na tom předchozím, takže se posouváš, místo abys cvičil náhodně.",
          },
          {
            title: "Vidíš svůj posun",
            body: "V klientské zóně máš deník tréninků. Vidíš, co jsi odcvičil, s jakou váhou a o kolik ses zlepšil.",
          },
        ],
        price: "700 Kč",
        unit: "/ trénink cca 75 min",
        description:
          "Trénink 1:1 v BlackField gym na náměstí SNP. Každý trénink navazuje na ten předchozí a v klientské zóně vidíš, co jsi odcvičil.",
        includes: [
          "Každý cvik máš pod kontrolou",
          "Tréninky na sebe navazují, žádné náhodné cvičení",
          "Od začátečníků po pokročilé",
        ],
        photo: {
          src: "/photo-hero-bench.jpg",
          alt: "Martin Pavlovský při tlaku s jednoručkami na lavici",
          position: "50% 40%",
        },
      },
      {
        kind: "offer",
        name: "Tréninkový plán",
        howItWorks: [
          {
            title: "Konzultace",
            body: "Probereme tvůj cíl, zkušenosti, omezení a jestli chceš cvičit v posilovně, doma, nebo obojí. Součástí je i měření složení těla na InBody, ať víš, odkud startuješ. Časem se můžeš znovu změřit a zjistit, jak ti plán funguje. Stejně jako u nutričního plánu je potřeba absolvovat jednu konzultaci, 500 Kč navíc.",
          },
          {
            title: "Do pár dní máš plán",
            body: "V klientské zóně najdeš rozpis tréninků s cviky, sériemi, opakováním a popisem techniky.",
          },
          {
            title: "Cvičíš sám podle plánu",
            body: "Plán máš v telefonu, takže v posilovně i doma víš, co a jak cvičit. Plán zůstává tvůj napořád.",
          },
        ],
        price: "1 990 Kč",
        unit: "+ konzultace 500 Kč",
        description:
          "Rozpis tréninků podle tvých zkušeností a cílů, do posilovny i na doma.",
        sampleHref: "/ukazky/treninkovy-plan.pdf",
        screenshot: {
          src: "/sluzby/trenink/telefon-plan.jpg",
          alt: "Tréninkový plán v klientské zóně v telefonu, v posilovně nad podložkou s kettlebellem",
          position: "50% 30%",
        },
      },
      {
        kind: "offer",
        name: "Balíčky tréninků",
        howItWorks: [
          {
            title: "Vybereš si 5, nebo 10 tréninků",
            body: "Balíček zaplatíš jednou a jednotlivý trénink tě vyjde levněji.",
          },
          {
            title: "Termíny domluvíme průběžně",
            body: "Ideálně jeden až dva tréninky týdně, ať na sebe navazují a máš z nich co nejvíc.",
          },
          {
            title: "Posun vidíš v klientské zóně",
            body: "V deníku máš každý odcvičený trénink, s jakou váhou jsi cvičil a o kolik ses zlepšil.",
          },
        ],
        wide: true,
        price: "od 3 325 Kč",
        description: "Pro pravidelné tréninky. Čím víc, tím výhodnější trénink.",
        variants: [
          { label: "5 tréninků", price: "3 325 Kč" },
          { label: "10 tréninků", price: "6 300 Kč" },
        ],
      },
      {
        kind: "photo",
        photo: {
          src: "/sluzby/trenink/cinky.jpg",
          alt: "Martin Pavlovský u stojanu s jednoručkami v BlackField gym",
          position: "50% 30%",
        },
      },
    ],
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
      "Klasická i sportovní masáž pro každého, kdo potřebuje ulevit tělu, ať po tréninku, nebo po dlouhém dni v práci. Než začnu, probereme, co tě trápí, a zaměřím se přesně tam, kde to potřebuješ. Nemusíš chodit ani na trénink, ani na výživu.",
    highlights: [
      "Uvolní ztuhlé svaly po tréninku i po dni u počítače",
      "Tělo se rychleji zregeneruje, takže z tréninku dostaneš víc",
      "S sebou nic nepotřebuješ, všechno pro tebe nachystám",
      "Přijít může každý, nemusíš být klient tréninku ani výživy",
    ],
    format: "Cesta integrity, Brno-Jundrov",
    ctaLabel: "Chci přijít na masáž",
    listOverview: {
      intro:
        "Klasická a sportovní masáž pro lepší regeneraci. Přijít může každý, nemusíš být klient tréninku ani výživy.",
      pillarOffers: ["Klasická masáž", "Sportovní masáž", "Délka 30, 60 nebo 90 minut"],
      unit: "/ 30 min",
    },
    bookingHref: "/rezervace?sluzba=masaz",
    catalog: [
      {
        kind: "offer",
        featured: true,
        name: "Masáž 60 minut",
        howItWorks: [
          {
            title: "Vybereš si délku a termín",
            body: "30, 60, nebo 90 minut. Termín si zarezervuješ online.",
          },
          {
            title: "Probereme, co tě trápí",
            body: "Než začnu, zeptám se na tvůj zdravotní stav, trénink a místa, která bolí nebo jsou ztuhlá.",
          },
          {
            title: "Masáž podle toho, co tělo potřebuje",
            body: "Klasická, nebo sportovní, v plně vybaveném centru Cesta integrity v Jundrově. S sebou nic nepotřebuješ.",
          },
        ],
        orderGroup: "masaz",
        tall: true,
        price: "900 Kč",
        description:
          "Klasická, nebo sportovní, podle toho, co tělo zrovna potřebuje. Dost času na záda, šíji i nohy.",
        includes: [
          "Na začátku probereme, co tě trápí",
          "Plně vybavené centrum Cesta integrity v Jundrově",
          "S sebou nic nepotřebuješ",
        ],
      },
      {
        kind: "offer",
        name: "Masáž 30 minut",
        orderGroup: "masaz",
        price: "500 Kč",
        description: "Na jednu konkrétní partii, třeba šíji nebo bedra.",
      },
      {
        kind: "offer",
        name: "Masáž 90 minut",
        orderGroup: "masaz",
        price: "1 200 Kč",
        description: "Celé tělo, nebo víc času na hlubší práci.",
      },
    ],
    overview: {
      summary:
        "Klasická a sportovní masáž na 30, 60 nebo 90 minut. Pro regeneraci po tréninku i po dni u počítače.",
      teaser:
        "Uleví ztuhlým svalům po tréninku i zádům po dni u počítače. Přijít můžeš, i když nechodíš na trénink ani na výživu.",
      forWhom: [
        "Po tréninku máš ztuhlé svaly a dlouho se z toho dostáváš.",
        "Celý den sedíš u počítače a bolí tě záda nebo šíje.",
        "Nechodíš na trénink ani na výživu, jen si chceš odpočinout.",
      ],
      gains: [
        "Nejdřív probereme, co tě trápí, a zaměřím se přesně tam.",
        "S sebou nic nepotřebuješ, všechno je připravené.",
        "Přijít můžeš i bez tréninku nebo výživy.",
      ],
      place: "Cesta integrity, Brno-Jundrov",
    },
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
  // Not one of the three pillars (on the overview it shares a row with
  // masáž). Its two offers are bookable (0107 migration, 30 min each in the
  // calendar); „Tejpování k masáži“ is an add-on, so it stays „Domluvit“.
  {
    id: "kineziotejping",
    icon: Bandage,
    name: "Kineziotejping",
    price: "350 Kč",
    unit: "/ jedna partie",
    intro:
      "Pružný tejp, který podpoří přetížený sval nebo kloub a nebrání ti v pohybu. Hodí se při bolesti zad, kolene nebo ramene, při návratu ke sportu i do běžného dne. Než nalepím první proužek, probereme, co tě trápí. A když tejp smysl nedává, řeknu ti to na rovinu.",
    highlights: [
      "Podpora přetíženého svalu nebo kloubu bez omezení pohybu",
      "Vydrží několik dní, i při tréninku a ve sprše",
      "Na začátku probereme, co tě trápí a kde",
      "Přijít může každý, nemusíš být klient tréninku ani výživy",
    ],
    format: "Cesta integrity, Brno-Jundrov, nebo kde spolu trénujeme",
    detailFormat: "Cesta integrity, Brno-Jundrov, nebo kde spolu trénujeme",
    ctaLabel: "Domluvit tejpování",
    listOverview: {
      intro:
        "Pružný tejp pro přetížené svaly a klouby. Podpoří tě při tréninku i v běžném dni.",
      pillarOffers: ["Jedna partie", "Více partií najednou", "Tejpování k masáži"],
      unit: "/ jedna partie",
    },
    catalog: [
      {
        kind: "offer",
        featured: true,
        name: "Tejpování jedné partie",
        orderGroup: "kineziotejping",
        howItWorks: [
          {
            title: "Domluvíme se",
            body: "Napíšeš mi, co tě trápí, a domluvíme termín. V Cesta integrity v Jundrově, nebo tam, kde spolu trénujeme.",
          },
          {
            title: "Probereme, co tě trápí",
            body: "Zeptám se, kde a kdy to bolí a co děláš. Když tejp smysl nedává, řeknu ti to na rovinu.",
          },
          {
            title: "Nalepím tejp a ukážu ti, jak s ním zacházet",
            body: "Tejp vydrží zhruba 3 až 5 dní, i při tréninku a ve sprše. Ukážu ti, jak ho po pár dnech šetrně sundat.",
          },
        ],
        tall: true,
        price: "350 Kč",
        unit: "cca 20 min",
        description:
          "Jedno místo, které potřebuje podporu: koleno, kotník, rameno, šíje, nebo bedra.",
        includes: [
          "Na začátku probereme, co tě trápí",
          "Ukážu ti, jak s tejpem zacházet a kdy ho sundat",
          "Tejp vydrží zhruba 3 až 5 dní",
        ],
      },
      {
        kind: "offer",
        name: "Tejpování více partií",
        orderGroup: "kineziotejping",
        price: "550 Kč",
        unit: "cca 30 min",
        description: "Dvě a víc míst najednou, třeba záda a ramena, nebo obě kolena.",
      },
      {
        kind: "offer",
        name: "Tejpování k masáži",
        price: "+ 200 Kč",
        unit: "k jakékoliv masáži",
        description:
          "Po masáži nalepím tejp na místo, na kterém jsme pracovali, ať úleva vydrží déle.",
      },
    ],
    overview: {
      summary:
        "Tejpování přetížených svalů a kloubů pružným tejpem. Jedna partie, víc míst najednou, nebo k masáži.",
      teaser:
        "Pružný tejp ulevuje přetíženým místům při tréninku i v běžném dni. Hodí se třeba při bolesti zad, kolene nebo při návratu ke sportu.",
      forWhom: [
        "Máš přetížené koleno, rameno nebo záda.",
        "Vracíš se ke sportu po pauze nebo po zranění.",
        "Chceš, aby úleva po masáži vydržela déle.",
      ],
      gains: [
        "Na začátku probereme, co tě trápí.",
        "Tejp vydrží zhruba 3 až 5 dní, i při tréninku a ve sprše.",
        "Ukážu ti, jak s ním zacházet a kdy ho sundat.",
      ],
      place: "Cesta integrity, Brno-Jundrov, nebo kde spolu trénujeme",
    },
    seoTitle: "Kineziotejping Brno",
    seoDescription:
      "Kineziotejping v Brně-Jundrově nebo při tréninku. Podpora přetížených svalů a kloubů od 350 Kč za jednu partii.",
    includes: [
      "Rozbor toho, co tě trápí, než začneme",
      "Tejpování jedné nebo více partií",
      "Rady, jak s tejpem zacházet a kdy ho sundat",
    ],
  },
];

// Shared fields with the given page's overrides applied on top.
export function resolveServiceContent(
  service: ServiceContent,
  context: ServicesListContext
): ServiceContent {
  return { ...service, ...service.listOverview, ...service.contextOverrides?.[context] };
}

export function getServiceContent(id: string): ServiceContent | null {
  return SERVICES_CONTENT.find((service) => service.id === id) ?? null;
}
