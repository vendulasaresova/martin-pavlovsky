import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Field } from "@/design-system/molecules/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/design-system/molecules/input-group"

const meta = { title: "Molekuly/Formulář/InputGroup", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Pole s přílohou: jednotka, měna, ikona. */
export const SJednotkou: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <Field label="Hmotnost">
        <InputGroup>
          <InputGroupInput type="number" inputMode="decimal" placeholder="72,4" />
          <InputGroupAddon align="inline-end">
            <InputGroupText>kg</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Field>
    </div>
  ),
}
