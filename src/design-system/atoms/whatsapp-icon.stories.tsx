import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { WhatsAppIcon } from "@/design-system/atoms/whatsapp-icon"

const meta = { title: "Atomy/Štítky a ikony/WhatsAppIcon", component: WhatsAppIcon, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Logo WhatsAppu jako ikona (lucide ho nemá). Velikost a barvu přebírá jako ostatní ikony. */
export const Výchozí: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <WhatsAppIcon className="size-4" />
      <WhatsAppIcon className="size-6" />
      <WhatsAppIcon className="size-8 text-success" />
    </div>
  ),
}
