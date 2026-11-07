import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Checkbox } from "@/design-system/atoms/checkbox"
import { Label } from "@/design-system/atoms/label"
import { Fieldset } from "@/design-system/molecules/field"

const GOALS = ["Být víc fit", "Mít více energie", "Zlepšení spánku"]

const meta = {
  title: "Molekuly/Formulář/Fieldset",
  component: Fieldset,
  args: {
    legend: "Doplňkové cíle",
    children: (
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {GOALS.map((goal) => (
          <Label key={goal} className="font-normal">
            <Checkbox name="goals" value={goal} />
            {goal}
          </Label>
        ))}
      </div>
    ),
  },
  argTypes: { size: { control: "select", options: ["default", "sm"] } },
} satisfies Meta<typeof Fieldset>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Víc prvků pod jedním nadpisem: skupina zaškrtávacích polí, kalendář s časy, volba platby.
 * Každá volba uvnitř má vlastní jméno (text vedle zaškrtávacího pole).
 */
export const Výchozí: Story = {}

export const SNápovědou: Story = { args: { description: "Vyber vše, co platí." } }

/** Inline chyba pod celou skupinou. */
export const SChybou: Story = { args: { error: "Vyber aspoň jeden cíl." } }
