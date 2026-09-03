import type { Metadata } from "next";

import { CtaBanner, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Časté dotazy",
  description:
    "Nejčastější otázky k tréninku, výživě a masážím — úroveň, čas, ceny, rušení termínů.",
};

const FAQ = [
  {
    q: "Nikdy jsem pořádně necvičil/a. Není to pro pokročilé?",
    a: "Naopak. Většina klientů začíná od nuly nebo po delší pauze. Plán stavím podle toho, kde jsi teď.",
  },
  {
    q: "Kolik času týdně to zabere?",
    a: "Trénink trvá zhruba 75 minut. U výživy jde spíš o rozhodnutí než o čas navíc — nevaříš víc, vaříš jinak.",
  },
  {
    q: "Musím počítat kalorie nebo držet dietu?",
    a: "Nemusíš nic vážit. Výživový plán funguje jako sada pravidel — jídlo si podle nich skládáš sám podle chuti. Žádné odříkání.",
  },
  {
    q: "Kde to celé probíhá? Jde to online?",
    a: "Konzultace k výživě jsou online přes Google Meet (osobně po domluvě), měření na InBody je v Brně-Modřicích. Osobní tréninky v BlackField gym na náměstí SNP, masáže v centru Cesta integrity v Jundrově.",
  },
  {
    q: "Jak rychle uvidím výsledky?",
    a: "První změny — energie, spánek, síla, méně bolestí — bývají za 4 až 6 týdnů. Zázraky za dva týdny neslibuju.",
  },
  {
    q: "Co když mě něco bolí nebo mám zranění?",
    a: "Řekni mi o tom na začátku. Plán tomu přizpůsobím a případně tě pošlu k fyzioterapeutovi. Nejsem lékař.",
  },
  {
    q: "Musím se zavázat na několik měsíců dopředu?",
    a: "Ne. Začínáme nezávaznou konzultací, dál pokračujeme po sezeních nebo po měsíci. Balíček je volba, ne podmínka.",
  },
  {
    q: "Jak funguje placení a rušení termínů?",
    a: "Převodem na fakturu, jednorázově i měsíčně. Zrušení víc než 24 hodin předem nic nestojí; při pozdějším se sezení počítá jako odchozené.",
  },
];

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="Časté dotazy"
        title="Než se ozveš."
        lead="Otázky, které dostávám nejčastěji. Pokud tvoje mezi nimi není, napiš."
      />

      <Section>
        <Accordion className="flex flex-col gap-3">
          {FAQ.map((item, i) => (
            <AccordionItem key={item.q} value={String(i)}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionPanel className="text-muted-foreground text-pretty">
                {item.a}
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <Section eyebrow="Nenašel/a jsi odpověď?" title="Zeptej se přímo.">
        <div className="flex flex-wrap gap-3">
          <SiteButton href={TRAINER_WHATSAPP_URL}>
            <WhatsAppIcon className="size-4" />
            Napsat na WhatsApp
          </SiteButton>
          <SiteButton href="mailto:ahoj@martinpavlovsky.cz" variant="outline">
            Napsat e-mail
          </SiteButton>
        </div>
      </Section>

      <CtaBanner secondaryLabel="Jak to probíhá" secondaryHref="/jak-to-probiha" />
    </>
  );
}
