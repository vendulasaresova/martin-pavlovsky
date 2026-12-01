import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { CalendarCheck, Dumbbell } from "lucide-react"

import { IconChip } from "@/design-system/atoms/icon-chip"

const meta = {
  title: "Atomy/Štítky a ikony/IconChip",
  component: IconChip,
  args: { children: <Dumbbell strokeWidth={1.5} /> },
  argTypes: {
    size: { control: "select", options: ["xs", "sm", "md", "lg", "xl"] },
    tone: { control: "select", options: ["neutral", "strong", "success", "warning", "danger", "emphasis"] },
  },
} satisfies Meta<typeof IconChip>

export default meta
type Story = StoryObj<typeof meta>

/** Ikona v kulatém podkladu: označuje, o jaký druh věci v řádku nebo kartě jde. */
export const Výchozí: Story = {}

export const Velikosti: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <IconChip key={size} {...args} size={size} />
      ))}
    </div>
  ),
}

export const VŘádku: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <IconChip>
        <CalendarCheck strokeWidth={1.5} />
      </IconChip>
      <div className="flex flex-col">
        <span className="text-sm font-medium">Osobní trénink</span>
        <span className="text-sm text-muted-foreground">Út 12. 11. · 17:00</span>
      </div>
    </div>
  ),
}

/** Na zvýrazněné kartě (Card variant="emphasis") má kruh barvu pozadí stránky, aby ikona nesplývala s podkladem. */
export const NaZvýrazněnéKartě: Story = {
  render: (args) => (
    <div className="flex items-center gap-3 rounded-card bg-emphasis p-4">
      <IconChip {...args} size="lg" tone="emphasis" />
      <span className="text-sm font-medium text-emphasis-foreground">Ještě jsme spolu nezačali</span>
    </div>
  ),
}
