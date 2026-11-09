import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { ChartCrosshair, ChartCrosshairDate } from "@/design-system/organisms/chart-crosshair"

const meta = { title: "Organismy/ChartCrosshair", component: ChartCrosshair, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Svislá linka a datum pod grafem v místě, kam míří kurzor nebo prst. Používají ho grafy měření. */
export const Výchozí: Story = {
  render: () => (
    <div className="relative h-40 max-w-sm rounded-lg bg-card p-4">
      <svg className="h-full w-full overflow-visible" viewBox="0 0 300 120">
        <polyline fill="none" stroke="var(--foreground)" strokeWidth="1.5" points="0,30 60,40 120,55 180,60 240,75 300,85" />
        <ChartCrosshair x={180} height={120} />
      </svg>
      <ChartCrosshairDate xPercent={60} label="19. 10." />
    </div>
  ),
}
