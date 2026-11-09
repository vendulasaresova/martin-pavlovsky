import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Price } from "@/design-system/atoms/price"

const meta = {
  title: "Atomy/Text a navigace/Price",
  component: Price,
  tags: ["!autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj

/**
 * Cena produktu nebo služby s tabulkovými číslicemi. Malé ceny (`sm`, `md`, `inherit`) v běžném
 * písmu, velké ceny na kartách nabídek a v ceníku (`lg`, `xl`, `2xl`) v písmu nadpisů.
 */
export const Velikosti: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <Price size="2xl">2 990 Kč</Price>
        <span className="text-sm text-muted-foreground">jednorázově</span>
      </div>
      <Price size="xl">5 230 Kč</Price>
      <Price size="md">700 Kč</Price>
      <div className="flex max-w-sm items-center justify-between text-sm">
        <span>Masáž 60 minut</span>
        <Price>900 Kč</Price>
      </div>
      <Price size="sm" className="text-muted-foreground">Zdarma</Price>
    </div>
  ),
}
