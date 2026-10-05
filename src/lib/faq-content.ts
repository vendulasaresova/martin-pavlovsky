// Shared FAQ source for /caste-dotazy (everything) and each /sluzby/[id]
// detail page (only entries tagged with that service id) — one list, so a
// question answered on the FAQ page can't drift from the one on a detail page.
export type FaqEntry = {
  q: string;
  a: string;
  services: string[];
};

export const FAQ_CONTENT: FaqEntry[] = [
  {
    q: "Nikdy jsem pořádně necvičil/a. Není to pro pokročilé?",
    a: "Naopak. Většina klientů začíná od nuly nebo po delší pauze. Plán stavím podle toho, kde jsi teď.",
    services: ["trenink"],
  },
  {
    q: "Kolik času týdně to zabere?",
    a: "Trénink trvá 60 minut. U výživy jde spíš o rozhodnutí než o čas navíc — nevaříš víc, vaříš jinak.",
    services: ["trenink", "vyziva"],
  },
  {
    q: "Musím počítat kalorie nebo držet dietu?",
    a: "Nemusíš nic vážit. Výživový plán funguje jako sada pravidel — jídlo si podle nich skládáš sám podle chuti. Žádné odříkání.",
    services: ["vyziva"],
  },
  {
    q: "Kde to celé probíhá? Jde to online?",
    a: "Konzultace k výživě jsou online přes Google Meet (osobně po domluvě), měření na InBody je v Brně-Modřicích. Osobní tréninky v BlackField gym na náměstí SNP, masáže v centru Cesta integrity v Jundrově.",
    services: ["vyziva", "trenink"],
  },
  {
    q: "Jak rychle uvidím výsledky?",
    a: "První změny — energie, spánek, síla, méně bolestí — bývají za 4 až 6 týdnů. Zázraky za dva týdny neslibuju.",
    services: ["vyziva", "trenink"],
  },
  {
    q: "Co když mě něco bolí nebo mám zranění?",
    a: "Řekni mi o tom na začátku. Plán tomu přizpůsobím a případně tě pošlu k fyzioterapeutovi. Nejsem lékař.",
    services: ["trenink"],
  },
  {
    q: "Musím se zavázat na několik měsíců dopředu?",
    a: "Ne. Začínáme nezávazným úvodním setkáním, dál pokračujeme po sezeních nebo po měsíci. Balíček je volba, ne podmínka.",
    services: ["vyziva", "trenink"],
  },
  {
    q: "Jak funguje placení a rušení termínů?",
    a: "Převodem na fakturu, jednorázově i měsíčně. Zrušení víc než 24 hodin předem nic nestojí; při pozdějším se sezení počítá jako odchozené.",
    services: ["vyziva", "trenink"],
  },
  {
    q: "Jak u masáže probíhá první návštěva?",
    a: "Nejdřív si v krátkosti probereme zdravotní stav a tvoje preference. Potom masáž podle toho, co tělo právě potřebuje — sportovní, nebo relaxační, podle toho, co chceš.",
    services: ["masaz"],
  },
  {
    q: "Musím si s sebou něco nosit?",
    a: "Ne. Masáž probíhá v plně vybaveném centru Cesta integrity v Brně-Jundrově, nic s sebou nepotřebuješ.",
    services: ["masaz"],
  },
  {
    q: "Jak se na masáž objednám?",
    a: "Termín i zaměření domluvíme telefonicky po objednávce. Ať víme, na co se předem připravit.",
    services: ["masaz"],
  },
  {
    q: "60, nebo 90 minut?",
    a: "Pokud řešíš jednu konkrétní partii, stačí 60 minut. Delší masáž dává prostor pro celé tělo nebo pro hlubší práci.",
    services: ["masaz"],
  },
];
