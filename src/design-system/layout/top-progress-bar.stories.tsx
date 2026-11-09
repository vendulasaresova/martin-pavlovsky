import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { TopProgressBar } from "@/design-system/layout/top-progress-bar"

const meta = {
  title: "Kostra/TopProgressBar",
  component: TopProgressBar,
  tags: ["!autodocs"],
  // App Router navigation mocks (usePathname, useSearchParams).
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta
export default meta
type Story = StoryObj

/**
 * Tenký pruh nahoře, který běží při přechodu na jinou stránku. V aplikaci je jednou v kořenovém
 * layoutu. Tady se sám nespustí, protože se nenaviguje.
 */
export const Výchozí: Story = { render: () => <TopProgressBar /> }
