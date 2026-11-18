import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { PrintButton } from "@/design-system/atoms/print-button"

const meta = {
  title: "Atomy/Tlačítka/PrintButton",
  component: PrintButton,
} satisfies Meta<typeof PrintButton>

export default meta
type Story = StoryObj<typeof meta>

/** Otevře tisk prohlížeče (vytisknout nebo uložit jako PDF). Výživový plán, dárkové poukazy. */
export const Výchozí: Story = {}

export const VýraznéSPopiskem: Story = {
  args: { variant: "default", size: "xl", children: "Vytisknout nebo uložit PDF" },
}
