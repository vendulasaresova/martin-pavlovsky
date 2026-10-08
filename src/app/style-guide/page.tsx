import type { Metadata } from "next";
import { Dumbbell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Tile } from "@/components/ui/tile";
import { ThemeToggle } from "@/components/theme-toggle";
// Private / internal, never in search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

function Swatch({
  label,
  className,
  textClassName,
}: {
  label: string;
  className: string;
  textClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div
        className={`h-16 rounded-xl ring-1 ring-foreground/10 ${className}`}
      />
      <span className={`text-xs ${textClassName ?? "text-muted-foreground"}`}>
        {label}
      </span>
    </div>
  );
}

function Section({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function StyleGuidePage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-20 px-6 py-20">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <Eyebrow>Design systém — v0</Eyebrow>
          <ThemeToggle />
        </div>
        <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">
          Zaoblený minimalismus, čistá skoro-černá a bílá, jeden akcent v
          rezervě.
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Pracovní přehled tokenů a komponent pro platformu — trénink,
          výživa, masáž. Fotografie nese náladu služby, systém zůstává
          jednotný.
        </p>
      </header>

      <Section eyebrow="Barvy" title="Neutrály + rezervní akcent">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Swatch label="background" className="bg-background" />
          <Swatch
            label="foreground"
            className="bg-foreground"
            textClassName="text-muted-foreground"
          />
          <Swatch label="card" className="bg-card" />
          <Swatch label="border" className="bg-border" />
          <Swatch
            label="primary"
            className="bg-primary"
            textClassName="text-muted-foreground"
          />
          <Swatch label="secondary" className="bg-secondary" />
          <Swatch label="muted" className="bg-muted" />
          <Swatch
            label="wine (rezervní)"
            className="bg-wine"
            textClassName="text-wine"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Vínová (<code className="text-foreground">bg-wine</code> /{" "}
          <code className="text-foreground">text-wine</code>) není zapojená do
          žádné komponenty ve výchozím stavu — sahá se pro ni vědomě, na jeden
          konkrétní moment, ne plošně.
        </p>
      </Section>

      <Section eyebrow="Typografie" title="Geist, jedna rodina, více vah">
        <div className="flex flex-col gap-4">
          <p className="text-5xl font-medium tracking-tight">
            Guided by results
          </p>
          <p className="text-3xl font-medium tracking-tight">
            Rezervace → Péče → Progres
          </p>
          <p className="max-w-lg text-base text-foreground">
            Běžný odstavcový text pro popis služeb a obsah stránek — čitelný,
            klidný, bez zbytečné ozdobnosti.
          </p>
          <p className="text-sm text-muted-foreground">
            Sekundární / popisný text, štítky, meta informace.
          </p>
        </div>
      </Section>

      <Section eyebrow="Radius" title="Jeden token, konzistentní škála">
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
          {(
            [
              ["sm", "rounded-sm"],
              ["md", "rounded-md"],
              ["lg", "rounded-lg"],
              ["xl", "rounded-xl"],
              ["2xl", "rounded-2xl"],
              ["full", "rounded-full"],
            ] as const
          ).map(([label, cls]) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <div
                className={`size-16 bg-secondary ring-1 ring-foreground/10 ${cls}`}
              />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Tlačítka" title="Pilulka jako primární tvar">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Rezervovat konzultaci</Button>
          <Button variant="secondary">Zjistit více</Button>
          <Button variant="outline">Zobrazit ceník</Button>
          <Button variant="ghost">Zrušit</Button>
          <Button variant="link">Jak to funguje →</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Rezervovat konzultaci</Button>
          <Button size="sm">Rezervovat konzultaci</Button>
          <Button size="xs">Rezervovat konzultaci</Button>
        </div>
      </Section>

      <Section eyebrow="Karty" title="Solidní obsah, žádný glass">
        <div className="grid gap-6 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Trénink</CardTitle>
              <CardDescription>Cyklická služba</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Plán se upravuje mezi sezeními podle progresu.
              </p>
              <Badge variant="secondary">Balíček na 4 týdny</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Výživa</CardTitle>
              <CardDescription>Cyklická služba</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Jídelníček + konzultace + zpráva mezi sezeními.
              </p>
              <Badge variant="secondary">Měsíční program</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Masáž</CardTitle>
              <CardDescription>Reaktivní služba</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Jednotlivé sezení, kontraindikace a preference vedeny trvale.
              </p>
              <Badge variant="secondary">60 minut</Badge>
            </CardContent>
          </Card>
        </div>
        <p className="text-sm text-muted-foreground">
          Výchozí <code className="text-foreground">Card</code>: jemný ring
          místo stínu, statický obsah (ceníky, popisy, formuláře).
        </p>
      </Section>

      <Section
        eyebrow="Karty — elevated / interactive"
        title="Klientská zóna: žádný ring, stín jen když je karta klikatelná"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Card elevated>
            <CardContent className="flex flex-col gap-2">
              <CardTitle>Statická (elevated)</CardTitle>
              <p className="text-sm text-muted-foreground">
                <code className="text-foreground">{"<Card elevated>"}</code> —
                žádný ring/border, separace jde jen přes kontrast pozadí. Bez
                odkazu/onClick nemá stín — nic se s ní nedá udělat, tak
                nevypadá, že se dá zmáčknout.
              </p>
            </CardContent>
          </Card>
          <Tile title="Aktuální hmotnost">
            <span className="text-2xl font-semibold tracking-tight text-foreground">
              81,9 kg
            </span>
            <span className="text-xs text-muted-foreground">
              −0,6 kg oproti poslednímu měření
            </span>
          </Tile>
          <Tile title="Trénink" icon={Dumbbell} href="#" size="lg">
            <p className="text-sm text-muted-foreground">
              Ikona + šipka v hlavičce, obsah dole — má{" "}
              <code className="text-foreground">href</code>, tak má i stín a
              hover-lift.
            </p>
          </Tile>
        </div>
        <p className="text-sm text-muted-foreground">
          <code className="text-foreground">Tile</code> (
          <code className="text-foreground">@/components/ui/tile</code>)
          vždy dostane <code className="text-foreground">elevated</code>{" "}
          tvar; stín/hover-lift/active-press (
          <code className="text-foreground">interactive</code>) přidá jen
          tehdy, když dostane <code className="text-foreground">href</code> —
          karta bez odkazu (jako „Aktuální hmotnost“ výše) zůstane plochá.
          Kdekoli jinde postavíš klikatelnou kartu ručně (
          <code className="text-foreground">{"<Link><Card ... /></Link>"}</code>
          ), přidej obě propy: <code className="text-foreground">elevated
          interactive</code>.
        </p>
      </Section>

      <Section eyebrow="Záložky" title="Podtržení, žádná pilulka">
        <Tabs defaultValue="prehled">
          <TabsList>
            <TabsTab value="prehled">Přehled</TabsTab>
            <TabsTab value="vyziva">Výživa</TabsTab>
            <TabsTab value="trenink">Trénink</TabsTab>
            <TabsTab value="mereni">Měření</TabsTab>
          </TabsList>
          <TabsPanel value="prehled" className="text-sm text-muted-foreground">
            Aktivní záložka: tmavý text + podtržení. Neaktivní: tlumený text,
            bez pozadí/pilulky.
          </TabsPanel>
          <TabsPanel value="vyziva" className="text-sm text-muted-foreground">
            Obsah panelu Výživa.
          </TabsPanel>
          <TabsPanel value="trenink" className="text-sm text-muted-foreground">
            Obsah panelu Trénink.
          </TabsPanel>
          <TabsPanel value="mereni" className="text-sm text-muted-foreground">
            Obsah panelu Měření.
          </TabsPanel>
        </Tabs>
      </Section>

      <Section
        eyebrow="Stat blok"
        title="Velké číslo, malý popisek — bez odstavců"
      >
        <div className="flex gap-10">
          <div className="flex flex-col gap-1">
            <span className="text-4xl font-medium tracking-tight">100+</span>
            <span className="text-sm text-muted-foreground">
              odcvičených klientů
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-4xl font-medium tracking-tight">99 %</span>
            <span className="text-sm text-muted-foreground">
              spokojenost klientů
            </span>
          </div>
        </div>
      </Section>

      <Section
        eyebrow="Glass efekt"
        title="Vyhrazeno pro přechod content ↔ fotka"
      >
        <div className="relative h-80 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,oklch(0.32_0.02_75),oklch(0.5_0.02_75),oklch(0.68_0.03_75))]">
          <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-4 py-2 text-sm text-white backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-white" />
            Trénink · Praha
          </div>
          <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-black/30 px-5 py-4 text-white backdrop-blur-md sm:left-auto sm:w-80">
            <div className="flex flex-col">
              <span className="text-sm font-medium">Jana Nováková</span>
              <span className="text-xs text-white/70">
                Osobní trénink · 4.9 ★
              </span>
            </div>
            <Button size="icon-sm" variant="secondary" className="shrink-0">
              →
            </Button>
          </div>
          <div className="absolute inset-0 flex items-center justify-center text-xs tracking-[0.14em] text-white/40 uppercase">
            placeholder fotografie
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Glass se používá jen tam, kde UI leží přímo na fotce (navigace,
          plovoucí karta terapeuta/kouče). Běžné karty na světlém pozadí výše
          zůstávají solidní.
        </p>
      </Section>
    </main>
  );
}
