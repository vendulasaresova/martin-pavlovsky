import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Input } from "@/design-system/atoms/input"

const meta = {
  title: "Atomy/Formulář/Input",
  component: Input,
  args: { placeholder: "jana@email.cz", "aria-label": "E-mail" },
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

/** Samotné pole. Ve formuláři vždy uvnitř `Field`, který mu dá popisek. */
export const Výchozí: Story = {}
export const Neplatné: Story = { args: { "aria-invalid": true, defaultValue: "8a,4" } }
export const Neaktivní: Story = { args: { disabled: true } }
