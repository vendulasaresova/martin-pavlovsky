import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { ChartCard } from "@/design-system/organisms/chart-card"

const meta = { title: "Organismy/ChartCard", component: ChartCard, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Karta pro graf: nadpis, volitelná akce vpravo a graf pod ním. */
export const Výchozí: Story = {
  render: () => (
    <div className="max-w-sm">
      <ChartCard title="Hmotnost">
        <div className="h-32 rounded-lg bg-muted" />
      </ChartCard>
    </div>
  ),
}
