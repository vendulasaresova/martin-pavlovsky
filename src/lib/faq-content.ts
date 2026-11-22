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
    q: "Jak dlouho tejp vydrží?",
    a: "Obvykle 3 až 5 dní. Můžeš s ním normálně trénovat i se sprchovat. Po sprše ho jen jemně osuš ručníkem, netři ho.",
    services: ["kineziotejping"],
  },
  {
    q: "Bolí nalepení nebo sundání tejpu?",
    a: "Nalepení nebolí. Sundávej ho pomalu a ve směru růstu chloupků, nejlíp po sprše, kdy lepidlo povolí.",
    services: ["kineziotejping"],
  },
  {
    q: "Pomůže tejp na každou bolest?",
    a: "Ne. Tejp je podpora, ne léčba. Ulevit může přetíženým svalům a kloubům, ale s čerstvým zraněním nebo silnou bolestí patří první krok k lékaři. Když tejp smysl nedává, řeknu ti to na rovinu.",
    services: ["kineziotejping"],
  },
  {
    q: "Nikdy jsem pořádně necvičil/a. Není to pro pokročilé?",
    a: "Naopak. Většina klientů začíná od nuly nebo po delší pauze. Tréninky i plán stavím podle tvé aktuální kondice a cílů.",
    services: ["trenink"],
  },
  // Two entries, not one shared: the answer differs per service, and on
  // /caste-dotazy (every entry at once) the questions must differ too.
  {
    q: "Kolik času mi trénink zabere?",
    a: "Jeden trénink trvá cca 75 minut. Většinou se domluvíme na jeden až dva tréninky týdně podle cíle a času. Když cvičíš sám podle plánu, rozvrhnu ho tak, aby se vešel do tvého týdne.",
    services: ["trenink"],
  },
  {
    q: "Kolik času mi výživa zabere?",
    a: "Na začátku vyplníš vstupní anamnézu, změříš se na InBody a sejdeme se na 45minutové vstupní konzultaci. Pak zhruba jednou za 3 týdny kontrolní konzultace na cca 30 minut, online, takže nemusíš nikam jezdit. Po domluvě i osobně. V běžném dni nejde o čas navíc. Nevaříš víc, vaříš jinak.",
    services: ["vyziva"],
  },
  {
    q: "Musím počítat kalorie nebo držet dietu?",
    a: "Nemusíš. Kalorie a makra máš v plánu spočítané, ty si jen skládáš jídla podle chuti. Žádné odříkání.",
    services: ["vyziva"],
  },
  {
    q: "Kde trénujeme?",
    a: "Osobní tréninky probíhají v BlackField gym na náměstí SNP v Brně. Tréninkový plán sestavím podle tvých cílů a aktuální kondice, do posilovny i na doma. Ke každému cviku máš popis provedení, takže víš, jak ho správně provést.",
    services: ["trenink"],
  },
  {
    q: "Probíhá výživa online?",
    a: "Konzultace jsou online přes Google Meet, po domluvě i osobně. Na InBody se měříš v Brně-Modřicích. Měření máš v ceně, termín si domluvíš přímo s InBody Brno. Změřit se můžeš i jinde, takové měření si ale platíš sám a cena konzultace zůstává stejná.",
    services: ["vyziva"],
  },
  {
    q: "Jak rychle uvidím výsledky z výživy?",
    a: "První změny, jako víc energie, lepší spánek, víc síly nebo méně bolestí, bývají znát v řádu pár týdnů. Během nich obvykle začne klesat i hmotnost, ale postupně, ne o 10 kilo za měsíc. Zázraky za 14 dní neslibuju.",
    services: ["vyziva"],
  },
  {
    q: "Jak rychle uvidím výsledky z tréninku?",
    a: "Víc energie a síly obvykle ucítíš už po pár týdnech. Cviky ti půjdou líp a i v běžném dni se ti bude lépe hýbat. Složení těla, tedy víc svalů a míň tuku, se mění postupně, v řádu měsíců. Zázraky za 14 dní neslibuju.",
    services: ["trenink"],
  },
  {
    q: "Co když mě něco bolí nebo mám zranění?",
    a: "Řekni mi o tom na začátku. Tréninky i plán tomu přizpůsobím. A protože nejsem lékař, u vážnějších potíží tě pošlu k fyzioterapeutovi.",
    services: ["trenink"],
  },
  {
    q: "Musím se zavázat na několik měsíců dopředu?",
    a: "Ne. Platíš jen za to, co si objednáš. Kdo chce, může si vzít balíček, třeba 10 tréninků nebo balíček Výživa. Je to volba, ne podmínka. Nic se neplatí měsíčně a nic se automaticky neprodlužuje.",
    services: ["vyziva", "trenink"],
  },
  {
    q: "Jak funguje placení a rušení termínů?",
    a: "Zaplatit můžeš online v klientské zóně, kartou, převodem přes QR kód nebo hotově. Fakturu ti na požádání vystavím. Zrušení víc než 24 hodin předem nic nestojí. Při pozdějším zrušení se sezení počítá jako odchozené.",
    services: ["vyziva", "trenink"],
  },
  {
    q: "Jak u masáže probíhá první návštěva?",
    a: "Nejdřív si v krátkosti probereme tvůj zdravotní stav a to, co ti vyhovuje. Podle toho pak zvolíme klasickou, nebo sportovní masáž a zaměřím se tam, kde to tělo nejvíc potřebuje.",
    services: ["masaz"],
  },
  {
    q: "Musím si s sebou něco nosit?",
    a: "Ne. Masáž probíhá v plně vybaveném centru Cesta integrity v Brně-Jundrově, nic s sebou nepotřebuješ.",
    services: ["masaz"],
  },
  {
    q: "Jak se na masáž objednám?",
    a: "Délku masáže i volný termín si vybereš přímo v rezervaci na webu. Když tam zrovna žádný termín není, zavolej mi nebo napiš na WhatsApp a domluvíme se.",
    services: ["masaz"],
  },
  {
    q: "30, 60, nebo 90 minut?",
    a: "30 minut stačí na jednu konkrétní partii. 60 minut je běžná volba, 90 minut dává prostor pro celé tělo nebo pro hlubší práci.",
    services: ["masaz"],
  },
];
