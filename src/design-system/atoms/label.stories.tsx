import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Checkbox } from "@/design-system/atoms/checkbox"
import { Label } from "@/design-system/atoms/label"

const meta = {
  title: "Atomy/Formulář/Label",
  component: Label,
} satisfies Meta<typeof Label>

export default meta

/**
 * Popisek kolem jedné volby (zaškrtávací pole, přepínač). Popisek nad polem dává `Field`,
 * ne samotný Label.
 */
export const KolemVolby: StoryObj<typeof meta> = {
  render: (args) => (
    <Label {...args} className="font-normal">
      <Checkbox />
      Mít více energie
    </Label>
  ),
}
