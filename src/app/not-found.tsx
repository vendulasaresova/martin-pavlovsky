import type { Metadata } from "next";

import { PageHero } from "@/design-system/layout/page-hero";
import { SiteButton } from "@/components/site/site-button";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = {
  title: "Stránka nenalezena",
};

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <PageHero
          eyebrow="Chyba 404"
          title="Tahle stránka neexistuje."
          lead="Možná se přesunula, nebo je v odkazu překlep. Vrať se na úvod nebo se podívej na služby."
        >
          <SiteButton href="/">Zpět na úvod</SiteButton>
          <SiteButton href="/sluzby" variant="ghost">
            Služby
          </SiteButton>
        </PageHero>
      </main>
      <SiteFooter />
    </>
  );
}
