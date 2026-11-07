import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Avatar } from "@/design-system/atoms/avatar"

const meta = {
  title: "Atomy/Štítky a ikony/Avatar",
  component: Avatar,
  args: { name: "Jana Nováková" },
  argTypes: { size: { control: "select", options: ["sm", "md", "xl"] } },
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

/** Fotka, nebo iniciály jména a příjmení. */
export const Výchozí: Story = {}

export const Velikosti: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <Avatar {...args} size="sm" />
      <Avatar {...args} size="md" />
      <Avatar {...args} size="xl" />
    </div>
  ),
}
