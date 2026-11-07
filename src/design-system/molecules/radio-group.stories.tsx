import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Label } from "@/design-system/atoms/label"
import { Fieldset } from "@/design-system/molecules/field"
import { RadioGroup, RadioGroupItem } from "@/design-system/molecules/radio-group"

const meta = { title: "Molekuly/Formulář/RadioGroup", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Klasické přepínače s kolečkem (dotazník). Pro pár voleb jako čipy nebo karty použij `ToggleGroup`. */
export const Výchozí: StoryObj = {
  render: () => (
    <Fieldset legend="Typ práce">
      <RadioGroup defaultValue="sedava">
        {[
          ["sedava", "Sedavá"],
          ["lehka", "Lehká fyzická"],
          ["tezka", "Těžká fyzická"],
        ].map(([value, label]) => (
          <Label key={value} className="font-normal">
            <RadioGroupItem value={value} />
            {label}
          </Label>
        ))}
      </RadioGroup>
    </Fieldset>
  ),
}
