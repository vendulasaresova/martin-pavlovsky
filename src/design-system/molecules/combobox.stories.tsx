import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/design-system/molecules/combobox"
import { Field } from "@/design-system/molecules/field"

const CLIENTS = ["Jana Nováková", "Petr Svoboda", "Eva Dvořáková", "Tomáš Černý"]

const meta = { title: "Molekuly/Formulář/Combobox", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Výběr s vyhledáváním, pro dlouhé seznamy (klienti, cviky). */
export const Výchozí: StoryObj = {
  render: () => (
    <div className="max-w-xs">
      <Field label="Klient">
        <Combobox items={CLIENTS}>
          <ComboboxInput placeholder="Začni psát jméno" />
          <ComboboxContent>
            <ComboboxEmpty>Nenalezeno.</ComboboxEmpty>
            <ComboboxList>
              {(name: string) => (
                <ComboboxItem key={name} value={name}>
                  {name}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
    </div>
  ),
}
