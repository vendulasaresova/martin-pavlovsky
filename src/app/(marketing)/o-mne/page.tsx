import type { Metadata } from "next";
import Image from "next/image";
import { Compass, HeartPulse, Route } from "lucide-react";

import { InlineBookingCta } from "@/components/site/inline-booking-panel";
import { FeatureList } from "@/design-system/molecules/feature-list";
import { Section } from "@/design-system/layout/section";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { pageContainerVariants } from "@/design-system/layout/page-container";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "O mně: výživový poradce a trenér z Brna",
  description:
    "Jsem Martin Pavlovský, výživový poradce, kondiční trenér a masér z Brna. Řeknu ti to na rovinu, opírám se o vědu a praxi.",
  alternates: { canonical: "/o-mne" },
};

// Stejný icon+title+description vzor jako homepage "Proof strip" — jen 3
// sloupce místo 4, jinak identická tmavá lišta (bg-inverse) pro
// vizuální konzistenci napříč webem.
const APPROACH = [
  {
    icon: Compass,
    title: "Nejdřív pochopit",
    description: "Nejdřív poznám tvoji rutinu, zvyky a cíle. Až potom tvořím plán. Žádné šablony, plán přesně pro tebe.",
  },
  {
    icon: HeartPulse,
    title: "Věda, ne dojmy",
    description: "Postupy s oporou ve výzkumu i praxi, které fungují v běžném životě. Nic z laboratoře, co by se nedalo dodržet.",
  },
  {
    icon: Route,
    title: "Dlouhá hra",
    description: "Nejde o pár kil na jednu sezónu. Chci, abys chápal, co děláš, a k dietám se už nemusel vracet.",
  },
];

const ACHIEVEMENTS = [
  "Bakalářský titul: Regenerace a výživa ve sportu",
  "Magisterský titul: Aplikovaná kineziologie a kondiční trénink",
  "Kurzy: výživa při diabetu mellitu I. a II. typu, výživa v prevenci kardiovaskulárních onemocnění, klasické a sportovní masáže a kondiční trénink ve volejbale",
  "Praxe: specialista v nutriční poradně Nutriadapt, trenér plážového volejbalu, profesionální volejbalista, výživový poradce, kondiční trenér a masér na volné noze přes 6 let",
];

export default function AboutPage() {
  return (
    <>
      {/* Vlastní hero jen pro tuhle stránku (ne sdílený PageHero) — kulaté
          foto zarovnané doprava na stejný řádek jako text, ostatní stránky
          na PageHero zůstávají beze změny. */}
      <section className="border-b border-border/60">
        <div className={cn(pageContainerVariants({ layout: "plain" }), "pt-14 pb-14 sm:pt-20 sm:pb-16")}>
          <div className="flex flex-wrap items-center justify-between gap-8">
            <div className="flex max-w-2xl flex-col gap-5">
              <Eyebrow>O mně</Eyebrow>
              <h1 className="text-display">
                Kdo za tím stojí.
              </h1>
              <p className="text-lg text-muted-foreground text-pretty">
                Jsem Martin Pavlovský, výživový poradce, kondiční trenér a masér.
              </p>
              <div className="mt-2 flex w-full flex-wrap items-center gap-3">
                <InlineBookingCta>Domluvit úvodní setkání</InlineBookingCta>
              </div>
            </div>
            <div className="relative size-44 shrink-0 overflow-hidden rounded-full ring-1 ring-foreground/10 sm:size-64">
              <Image
                src="/me.jpeg"
                alt="Martin Pavlovský, výživový poradce, kondiční trenér a masér z Brna"
                fill
                sizes="256px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tmavý pruh, stejný vzor jako homepage "Proof strip" — přístup
          zaslouží víc váhy než jen další fajfky, tohle ho odliší. */}
      <section className="bg-inverse text-inverse-foreground">
        <div className={cn(pageContainerVariants({ layout: "plain" }), "grid gap-12 py-12 sm:grid-cols-3 sm:py-16")}>
          {APPROACH.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex flex-col gap-2">
              <Icon className="size-5 shrink-0 text-inverse-foreground/70" strokeWidth={1.5} />
              <h3 className="text-h3 text-inverse-foreground">{title}</h3>
              <p className="text-sm text-inverse-foreground/70 text-pretty">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Section>
        <div className="grid gap-10 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h3 className="text-h3">O mně</h3>
            <div className="flex flex-col gap-4 text-sm text-muted-foreground text-pretty">
              <p>
                Vystudoval jsem Fakultu sportovních studií Masarykovy
                univerzity a sám jsem hrál volejbal profesionálně. Vím, co tělo
                potřebuje, aby podávalo výkon a vydrželo. Za 6 let praxe jsem
                ale viděl hlavně to, co s lidmi dělají polopravdy, extrémy a
                pilulky, které slibují zázraky.
              </p>
              <p>
                Proto to dělám jinak. Na rovinu, podle toho, co opravdu
                funguje, a tak, aby se to dalo dodržet i v běžném životě.
              </p>
              <p>
                Ode mě dostaneš upřímný přístup a jasné vedení. Od tebe čekám
                snahu. Bez výmluv, na obou stranách.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="text-h3">Ve zkratce</h3>
            <FeatureList items={ACHIEVEMENTS} className="text-sm" />
          </div>
        </div>
      </Section>
    </>
  );
}
