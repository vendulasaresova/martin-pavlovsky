import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Input } from "@/design-system/atoms/input"
import { Field } from "@/design-system/molecules/field"
import { FormDialog } from "@/design-system/organisms/form-dialog"

const meta = { title: "Organismy/FormDialog", component: FormDialog, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/**
 * Formulář v panelu: tlačítko otevře `Sheet`, pole jsou v těle, odeslání dole v patičce.
 * `action` je server action. Admin jím přidává služby, balíčky, měření a další.
 */
export const Výchozí: Story = {
  render: () => (
    <FormDialog trigger="+ Přidat službu" title="Přidat službu" action={async () => {}}>
      <Field label="Název">
        <Input name="name" />
      </Field>
      <Field label="Cena (Kč)">
        <Input name="price" inputMode="numeric" />
      </Field>
    </FormDialog>
  ),
}
