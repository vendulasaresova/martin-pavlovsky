import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { IconButton } from "@/design-system/atoms/icon-button"

const meta = {
  title: "Atomy/Tlačítka/IconButton",
  component: IconButton,
  args: { "aria-label": "Upravit", children: <Pencil /> },
  argTypes: {
    size: { control: "select", options: ["xs", "sm", "md", "lg"] },
    variant: { control: "select", options: ["ghost", "outline", "secondary", "default", "destructive"] },
  },
} satisfies Meta<typeof IconButton>

export default meta
type Story = StoryObj<typeof meta>

/** `aria-label` je povinný: bez viditelného textu je to jediné jméno tlačítka pro čtečky. */
export const Výchozí: Story = {}

export const Velikosti: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <IconButton key={size} {...args} size={size} />
      ))}
    </div>
  ),
}

export const Varianty: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <IconButton aria-label="Upravit">
        <Pencil />
      </IconButton>
      <IconButton aria-label="Přidat" variant="outline">
        <Plus />
      </IconButton>
      <IconButton aria-label="Smazat" variant="destructive">
        <Trash2 />
      </IconButton>
    </div>
  ),
}
