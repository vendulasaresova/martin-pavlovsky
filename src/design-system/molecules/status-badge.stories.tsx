import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { StatusBadge } from "@/design-system/molecules/status-badge"

const STATUSES = [
  "paid",
  "confirmed",
  "pending",
  "refundPending",
  "failed",
  "cancelled",
  "refunded",
  "unsold",
  "active",
  "redeemed",
  "expired",
  "draft",
] as const

const meta = {
  title: "Molekuly/Zpětná vazba/StatusBadge",
  component: StatusBadge,
  args: { status: "paid" },
  argTypes: { status: { control: "select", options: STATUSES } },
} satisfies Meta<typeof StatusBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Výchozí: Story = {}

/**
 * Jeden stav, jeden vzhled v klientské zóně i v adminu. Barvu určuje význam: hotovo zeleně,
 * čeká se na někoho oranžově, selhalo červeně, už neplatí tlumeně.
 */
export const VšechnyStavy: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {STATUSES.map((status) => (
        <StatusBadge key={status} status={status} />
      ))}
    </div>
  ),
}
