import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DurationField } from "@/design-system/molecules/duration-field"
import { Field } from "@/design-system/molecules/field"

const meta = { title: "Molekuly/Formulář/DurationField", component: DurationField, tags: ["!autodocs"] } satisfies Meta
export default meta

/** Délka jako minuty:sekundy. Šipky krokují po 5 s a přenášejí do minut (2:55 → 3:00). */
export const Vychozi: StoryObj = {
  name: "Výchozí",
  render: () => (
    <form className="max-w-40">
      <Field label="Odpočinek">
        <DurationField name="rest" defaultValue="1:30" placeholder="1:30" />
      </Field>
    </form>
  ),
}
