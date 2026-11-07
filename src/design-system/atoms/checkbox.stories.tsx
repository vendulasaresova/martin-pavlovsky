import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Checkbox } from "@/design-system/atoms/checkbox"
import { Label } from "@/design-system/atoms/label"

const meta = {
  title: "Atomy/Formulář/Checkbox",
  component: Checkbox,
} satisfies Meta<typeof Checkbox>

export default meta

/** Zaškrtávací pole má popisek vedle sebe: `Label` kolem něj. */
export const SPopiskem: StoryObj<typeof meta> = {
  render: (args) => (
    <Label className="font-normal">
      <Checkbox {...args} />
      Souhlasím se zpracováním údajů
    </Label>
  ),
}
