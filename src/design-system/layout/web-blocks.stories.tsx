import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { CtaBanner } from "@/design-system/layout/cta-banner"
import { PageHero } from "@/design-system/layout/page-hero"
import { Section } from "@/design-system/layout/section"
import { FeatureList } from "@/design-system/molecules/feature-list"

const meta = { title: "Kostra/Bloky webu", tags: ["!autodocs"], parameters: { layout: "fullscreen" } } satisfies Meta
export default meta

/** Stránka webu se skládá z těchto bloků: úvod (`PageHero`), pásy (`Section`) a tmavý závěr (`CtaBanner`). */
export const Stranka: StoryObj = {
  name: "Stránka",
  render: () => (
    <div data-zone="web" className="-m-6 bg-background">
      <PageHero eyebrow="Ceník" title="Ceny na rovinu." lead="Žádné vstupní poplatky, žádné automatické prodlužování." />
      <Section eyebrow="Náplň" title="Co si z toho odneseš?">
        <FeatureList items={["Jak si spočítat energetickou potřebu", "Načasování jídla kolem tréninku", "Které doplňky dávají smysl"]} />
      </Section>
      <CtaBanner title="Domluvme si úvodní setkání." description="Nezávazné a zdarma.">
        <Button variant="inverse" size="xl">Vybrat termín</Button>
      </CtaBanner>
    </div>
  ),
}
