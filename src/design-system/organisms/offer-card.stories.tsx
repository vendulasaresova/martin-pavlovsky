import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { OfferCard } from "@/design-system/organisms/offer-card"

const meta = { title: "Organismy/OfferCard", component: OfferCard, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Služba v ceníku nebo na stránce služby: název, popis, co obsahuje, cena a tlačítko dole. */
export const Vychozi: Story = {
  name: "Výchozí",
  render: () => (
    <div className="max-w-sm">
      <OfferCard
        name="Nutriční plán"
        description="Plán na míru podle tvého cíle, výsledků měření a návyků."
        variants={[{ label: "S výživovým omezením", price: "3 490 Kč" }]}
        price="2 990 Kč"
        unit="+ konzultace 500 Kč"
        cta={<Button variant="outline" size="sm">Objednat</Button>}
      />
    </div>
  ),
}

/** Oblíbená služba: větší název a cena, eyebrow „Oblíbené“, plné tlačítko. */
export const Oblibena: Story = {
  name: "Oblíbená",
  render: () => (
    <div className="max-w-md">
      <OfferCard
        size="featured"
        eyebrow="Oblíbené"
        name="Balíček Výživa"
        description="Úvodní konzultace, plán na míru a pět dalších konzultací."
        includes={["6 konzultací celkem", "InBody měření v ceně každé konzultace", "Kontrola zhruba jednou za tři týdny"]}
        price="5 230 Kč"
        unit="platnost 6 měsíců"
        cta={<Button size="xl">Objednat</Button>}
      />
    </div>
  ),
}
