import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Field } from "@/design-system/molecules/field"
import { FormSelect } from "@/design-system/molecules/form-select"

const meta = { title: "Molekuly/Formulář/FormSelect", component: FormSelect, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/**
 * Výběr z pevného seznamu, který se odešle s obyčejným formulářem (`name`). Pro formuláře se
 * server action. `autoSubmit` odešle formulář hned po výběru.
 */
export const Výchozí: Story = {
  render: () => (
    <div className="max-w-xs">
      <Field label="Kategorie">
        <FormSelect
          name="category"
          placeholder="Vyber kategorii"
          options={[
            { value: "trenink", label: "Trénink" },
            { value: "vyziva", label: "Výživa" },
            { value: "regenerace", label: "Masáž" },
          ]}
        />
      </Field>
    </div>
  ),
}
