import type { Metadata } from "next";
import { Compass, HeartPulse, Route } from "lucide-react";

import { CutoutCard, HeroCutoutCard } from "@/components/site/hero-cutout";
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

const HERO_PHOTO = {
  src: "/o-mne-martin-karta.png",
  alt: "Martin Pavlovský, výživový poradce, kondiční trenér a masér z Brna",
};

export default function AboutPage() {
  return (
    <>
      {/* Fotka v šedé kartě jako hero úvodní stránky na mobilu: na mobilu
          pod podnadpisem, od sm výš vpravo vedle textu. */}
      <section className="overflow-x-clip">
        <div className={cn(pageContainerVariants({ layout: "plain" }), "grid gap-6 pt-10 pb-10 sm:pt-12 sm:pb-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start lg:gap-28")}>
          <div className="flex flex-col items-start">
            <Eyebrow>O mně</Eyebrow>
            <h1 className="mt-5 text-display">Kdo za tím stojí.</h1>
            <p className="mt-5 text-lg text-muted-foreground text-pretty">
              Ahoj, jmenuju se Martin Pavlovský, ale ve sportu mi nikdo neřekne
              jinak než Vidli. Jsem výživový poradce, kondiční trenér a masér
              z Brna. Pomáhám lidem jíst, trénovat a regenerovat tak, aby to
              dávalo smysl a vydrželo jim to co nejdéle, a to i ve shonu
              každodenního života.
            </p>
            <HeroCutoutCard photo={HERO_PHOTO} className="mt-12" />
            <InlineBookingCta className="mt-8 sm:mt-7">
              Domluvit úvodní setkání
            </InlineBookingCta>
          </div>
          {/* Od sm výš stejná šedá karta jako na mobilu, jen větší, vpravo
              vedle textu. */}
          <HeroCutoutCard
            photo={HERO_PHOTO}
            className="hidden sm:block sm:h-80 lg:h-96 lg:max-w-md lg:justify-self-end"
          />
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
            <h2 className="text-h1">O mně</h2>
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
            <h2 className="text-h1">Ve zkratce</h2>
            <FeatureList items={ACHIEVEMENTS} className="text-sm" />
          </div>
        </div>
      </Section>

      {/* Jeden citát s fotkou: jak pracuju, v jedné myšlence. */}
      <Section>
        <figure className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-12">
          <CutoutCard
            photo={{
              src: "/o-mne-data-vyrez.png",
              alt: "Martin Pavlovský s činkou v jedné ruce a notebookem v druhé",
              width: 1000,
              height: 1044,
            }}
            sizes="(min-width: 768px) 28rem, 90vw"
            className="mx-auto aspect-[4/3] w-full max-w-md"
          />
          <div className="flex flex-col gap-6">
            <blockquote className="text-headline text-balance">
              „Pracuju s daty, ne s dojmy. Měření ukáže, co funguje, a já pak
              hledám balanc, který zvládneš držet. Aby ses cítil dobře, tvoje
              tělo fungovalo a k lékaři chodil jen na preventivku.“
            </blockquote>
            <figcaption className="text-sm text-muted-foreground">
              – Martin Pavlovský
            </figcaption>
          </div>
        </figure>
      </Section>
    </>
  );
}
