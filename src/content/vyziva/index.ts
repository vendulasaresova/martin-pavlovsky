// Průvodce výživou — the theory that comes with a nutrition plan, shown in the
// client zone at /client/plan/[assignmentId]/pruvodce. One .mdx file per
// chapter in this folder (named by its slug); this list is the single source
// of their order, grouping, titles and blurbs — navigation, the overview page
// and Předchozí / Další all read it. A slug not listed here is a 404.
//
// Text: Martin's own guide, rewritten to the client zone's tykání. The
// "Zdravotní doporučení" part is left out until its texts are finished.

export type GuideChapter = {
  slug: string;
  title: string;
  description: string;
  minutes: number;
};

export type GuidePart = { title: string; chapters: GuideChapter[] };

export const GUIDE_PARTS: GuidePart[] = [
  {
    title: "Začínáme",
    chapters: [
      {
        slug: "predstaveni-planu",
        title: "Představení plánu",
        description: "Co od plánu čekat, jak k němu přistupuji a proč na trpělivosti záleží.",
        minutes: 2,
      },
      {
        slug: "jak-pracovat-s-jidelnickem",
        title: "Jak pracovat s jídelníčkem",
        description: "Vážení surovin, odhad porcí a o kolik se jídlo změní po uvaření.",
        minutes: 3,
      },
    ],
  },
  {
    title: "Základy",
    chapters: [
      {
        slug: "energeticka-bilance",
        title: "Energetická bilance",
        description: "Proč se hubne a přibírá a z čeho se skládá tvůj denní výdej.",
        minutes: 3,
      },
      {
        slug: "rychlost-hubnuti",
        title: "Rychlost hubnutí",
        description: "Jaké tempo je zdravé a proč hmotnost občas stojí.",
        minutes: 2,
      },
    ],
  },
  {
    title: "Makroživiny",
    chapters: [
      {
        slug: "sacharidy",
        title: "Sacharidy",
        description: "Hlavní zdroj energie: kolik jich jíst a které vybírat.",
        minutes: 4,
      },
      {
        slug: "bilkoviny",
        title: "Bílkoviny",
        description: "Stavební materiál těla, který nejlépe zasytí.",
        minutes: 3,
      },
      {
        slug: "tuky",
        title: "Tuky",
        description: "Proč je potřebuješ a které tuky jsou ty dobré.",
        minutes: 3,
      },
    ],
  },
  {
    title: "Životní styl",
    chapters: [
      {
        slug: "pitny-rezim",
        title: "Pitný režim",
        description: "Kolik pít, jak poznat nedostatek tekutin a co pít.",
        minutes: 3,
      },
      {
        slug: "pohyb",
        title: "Pohyb",
        description: "Silový a aerobní pohyb, NEAT a proč chrání svaly při hubnutí.",
        minutes: 4,
      },
      {
        slug: "spanek",
        title: "Spánek",
        description: "Jak spánek ovlivňuje hlad, hormony a regeneraci.",
        minutes: 4,
      },
      {
        slug: "chute-a-hlad",
        title: "Chutě a hlad",
        description: "Jak odlišit hlad od chuti a co dělat, když přijde večerní hlad.",
        minutes: 4,
      },
      {
        slug: "alkohol",
        title: "Alkohol",
        description: "Kolik energie má, co dělá se spánkem a jak s ním počítat.",
        minutes: 4,
      },
    ],
  },
  {
    title: "V kuchyni a venku",
    chapters: [
      {
        slug: "vyber-potravin",
        title: "Jaké potraviny vybírat",
        description: "Zelenina, ovoce, pečivo a dochucování: co volit při nákupu.",
        minutes: 4,
      },
      {
        slug: "priprava-jidel",
        title: "Příprava jídel",
        description: "Které způsoby přípravy šetří živiny a kterým se spíš vyhnout.",
        minutes: 4,
      },
      {
        slug: "restaurace",
        title: "Jídlo v restauracích",
        description: "Jak si vybrat v restauraci a nevybočit z plánu.",
        minutes: 3,
      },
    ],
  },
  {
    title: "Jídla dne",
    chapters: [
      {
        slug: "snidane",
        title: "Snídaně",
        description: "Kdy snídat a jak poskládat snídani, která tě zasytí.",
        minutes: 3,
      },
    ],
  },
];

export const GUIDE_CHAPTERS: GuideChapter[] = GUIDE_PARTS.flatMap((part) => part.chapters);

export function findGuideChapter(slug: string) {
  const index = GUIDE_CHAPTERS.findIndex((chapter) => chapter.slug === slug);
  if (index === -1) return null;
  return {
    chapter: GUIDE_CHAPTERS[index],
    part: GUIDE_PARTS.find((part) => part.chapters.some((c) => c.slug === slug))!,
    previous: GUIDE_CHAPTERS[index - 1] ?? null,
    next: GUIDE_CHAPTERS[index + 1] ?? null,
  };
}
