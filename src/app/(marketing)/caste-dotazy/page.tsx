import type { Metadata } from "next";

import { Faq } from "@/components/site/faq";
import { CtaBanner, PageHero, Section } from "@/components/site/page-section";
import { SiteButton } from "@/components/site/site-button";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { FAQ_CONTENT } from "@/lib/faq-content";

export const metadata: Metadata = {
  title: "Časté dotazy",
  description:
    "Nejčastější otázky k tréninku, výživě a masážím — úroveň, čas, ceny, rušení termínů.",
};

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="Časté dotazy"
        title="Než se ozveš."
        lead="Otázky, které dostávám nejčastěji. Pokud tvoje mezi nimi není, napiš."
      />

      <Section>
        <Faq items={FAQ_CONTENT} />
      </Section>

      <Section eyebrow="Nenašel/a jsi odpověď?" title="Zeptej se přímo.">
        <div className="flex flex-wrap gap-3">
          <SiteButton href={TRAINER_WHATSAPP_URL}>
            <WhatsAppIcon className="size-4" />
            Napsat na WhatsApp
          </SiteButton>
          <SiteButton href="mailto:martinpavlovsky@email.cz" variant="outline">
            Napsat e-mail
          </SiteButton>
        </div>
      </Section>

      <CtaBanner secondaryLabel="Jak to probíhá" secondaryHref="/jak-to-probiha" />
    </>
  );
}
