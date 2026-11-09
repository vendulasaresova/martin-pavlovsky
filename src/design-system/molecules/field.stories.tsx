import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DatePickerField } from "@/design-system/molecules/date-picker-field"
import { Input } from "@/design-system/atoms/input"
import { Textarea } from "@/design-system/atoms/textarea"
import { Field } from "@/design-system/molecules/field"

const meta = {
  title: "Molekuly/Formulář/Field",
  component: Field,
  args: { label: "E-mail", children: <Input type="email" placeholder="jana@email.cz" /> },
  argTypes: { size: { control: "select", options: ["default", "sm"] } },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Popisek + pole, propojené pro čtečky obrazovky. `id` ani `htmlFor` se nepíšou: Field je
 * vygeneruje sám. Panel Accessibility dole ukáže, že pole má jméno.
 */
export const Výchozí: Story = {}

/** Nápověda pod polem se čte spolu s ním. */
export const SNápovědou: Story = {
  args: {
    label: "Cílová hmotnost (kg)",
    description: "Ulož jen pokud se cíl opravdu mění.",
    children: <Input inputMode="decimal" defaultValue="68" />,
  },
}

/**
 * Inline chyba přímo pod polem: ikona + text, pole se označí jako neplatné (červený okraj) a
 * čtečka chybu hned přečte. Stav nikdy jen barvou.
 */
export const SChybou: Story = {
  args: {
    label: "Hmotnost (kg)",
    error: "Zadej číslo, třeba 72,4.",
    children: <Input inputMode="decimal" defaultValue="7a" />,
  },
}

/** `sm`: menší popisek a mezera, pro husté řádky v adminu. */
export const Malé: Story = {
  render: () => (
    <div className="grid max-w-md grid-cols-3 gap-3">
      <Field label="Bílkoviny (g)" size="sm">
        <Input inputMode="decimal" defaultValue="140" />
      </Field>
      <Field label="Sacharidy (g)" size="sm">
        <Input inputMode="decimal" defaultValue="220" />
      </Field>
      <Field label="Tuky (g)" size="sm">
        <Input inputMode="decimal" defaultValue="60" />
      </Field>
    </div>
  ),
}

/** Funguje i s vlastními prvky: textarea, výběr data. */
export const RůznéPrvky: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-4">
      <Field label="Poznámka">
        <Textarea placeholder="Cokoli, co mám vědět" />
      </Field>
      <Field label="Datum">
        <DatePickerField name="date" />
      </Field>
    </div>
  ),
}
