import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { PriceSummary } from "@/design-system/molecules/price-summary"
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group"

const meta = {
  title: "Molekuly/Obsah/PriceSummary",
  component: PriceSummary,
  tags: ["!autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj

/** Cena těsně před objednáním, s krátkou poznámkou. */
export const Vychozi: Story = {
  render: () => (
    <div className="max-w-md">
      <PriceSummary price="2 250 Kč" caption="platí 6 měsíců od zaplacení" />
    </div>
  ),
}

/** S volbou mezi celou částkou a zálohou (rezervace v klientské zóně). */
export const SVolbou: Story = {
  render: function Render() {
    const [choice, setChoice] = useState("full")
    return (
      <div className="max-w-md">
        <PriceSummary
          price="700 Kč"
          caption={choice === "full" ? "Potvrdíš rezervaci platbou celé částky přes QR." : "Zbytek (500 Kč) doplatíš hotově na místě."}
        >
          <ToggleGroup variant="segmented" aria-label="Kolik zaplatit" value={choice} onValueChange={setChoice} className="w-full">
            <ToggleGroupItem value="full" className="flex-1">Celou částku</ToggleGroupItem>
            <ToggleGroupItem value="deposit" className="flex-1">Zálohu 200 Kč</ToggleGroupItem>
          </ToggleGroup>
        </PriceSummary>
      </div>
    )
  },
}
