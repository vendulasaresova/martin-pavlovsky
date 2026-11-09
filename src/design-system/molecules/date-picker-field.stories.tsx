import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DatePickerField } from "@/design-system/molecules/date-picker-field"
import { Field } from "@/design-system/molecules/field"

const meta = { title: "Molekuly/Formulář/DatePickerField", component: DatePickerField, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Výběr data v kalendáři. Odesílá se s formulářem jako obyčejné pole (`name`). Vždy uvnitř `Field`. */
export const Výchozí: Story = {
  render: () => (
    <div className="max-w-xs">
      <Field label="Datum měření">
        <DatePickerField name="measuredAt" defaultValue="2026-11-02" />
      </Field>
    </div>
  ),
}
