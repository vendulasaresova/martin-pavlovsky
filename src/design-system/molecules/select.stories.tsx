import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Field } from "@/design-system/molecules/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/design-system/molecules/select"

const ITEMS = [
  { value: "hubnuti", label: "Hubnutí" },
  { value: "nabirani", label: "Nabírání svalů" },
  { value: "udrzovani", label: "Udržování" },
]

const meta = { title: "Molekuly/Formulář/Select", tags: ["!autodocs"] } satisfies Meta

export default meta

/**
 * Výběr ze seznamu. Ve formuláři odesílaném přes server action použij `FormSelect`
 * (`components/admin/form-select`), který hodnotu pošle skrytým polem.
 */
export const Výchozí: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <Field label="Primární cíl">
        <Select items={ITEMS}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Vyber cíl" />
          </SelectTrigger>
          <SelectContent>
            {ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  ),
}
