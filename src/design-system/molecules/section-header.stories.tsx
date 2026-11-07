import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { SectionHeader } from "@/design-system/molecules/section-header"

const meta = {
  title: "Molekuly/Obsah/SectionHeader",
  component: SectionHeader,
  args: { title: "Nejbližší termíny" },
} satisfies Meta<typeof SectionHeader>

export default meta
type Story = StoryObj<typeof meta>

/** Nadpis sekce (`text-h2`). */
export const Výchozí: Story = {}

/** S odkazem na celý seznam. */
export const SOdkazem: Story = { args: { link: { href: "/client/terminy", label: "Všechny termíny" } } }

/** S akcí vpravo. */
export const SAkcí: Story = {
  args: {
    title: "Služby",
    action: (
      <Button size="sm" variant="outline">
        + Přidat službu
      </Button>
    ),
  },
}
