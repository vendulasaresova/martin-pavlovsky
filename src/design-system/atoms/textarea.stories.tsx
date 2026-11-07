import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Textarea } from "@/design-system/atoms/textarea"

const meta = {
  title: "Atomy/Formulář/Textarea",
  component: Textarea,
  args: { placeholder: "Cokoli, co mám vědět", "aria-label": "Poznámka" },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

/** Víceřádkový text. Roste s obsahem. Ve formuláři uvnitř `Field`. */
export const Výchozí: Story = {}
export const Neaktivní: Story = { args: { disabled: true } }
