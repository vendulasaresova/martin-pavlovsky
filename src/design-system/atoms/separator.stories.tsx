import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Separator } from "@/design-system/atoms/separator"

const meta = {
  title: "Atomy/Struktura/Separator",
  component: Separator,
} satisfies Meta<typeof Separator>

export default meta

export const Výchozí: StoryObj<typeof meta> = {
  render: (args) => (
    <div className="flex max-w-sm flex-col gap-3 text-sm">
      <span>Nahoře</span>
      <Separator {...args} />
      <span>Dole</span>
    </div>
  ),
}
