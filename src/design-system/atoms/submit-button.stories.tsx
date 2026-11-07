import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { SubmitButton } from "@/design-system/atoms/submit-button"

const meta = {
  title: "Atomy/Tlačítka/SubmitButton",
  component: SubmitButton,
  args: { size: "sm", variant: "outline" },
} satisfies Meta<typeof SubmitButton>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Odešle okolní `<form>` a během odesílání sám ukáže „Ukládám…“ (`useFormStatus`). Musí být uvnitř
 * formuláře. Jiný text při čekání: `loadingText="Přidávám…"`.
 */
export const Výchozí: Story = {
  render: (args) => (
    <form onSubmit={(event) => event.preventDefault()}>
      <SubmitButton {...args} />
    </form>
  ),
}

/** Tak vypadá během odesílání. */
export const Odesílání: Story = {
  render: () => (
    <Button size="sm" variant="outline" loading loadingText="Ukládám…">
      Uložit
    </Button>
  ),
}
