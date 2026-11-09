import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Logo } from "@/design-system/atoms/logo"

const meta = {
  title: "Atomy/Text a navigace/Logo",
  component: Logo,
  tags: ["!autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj

/** Logo „Martin Pavlovský“ v písmu nadpisů. Barvu přebírá z okolí: světlá stránka i tmavý pás. */
export const Výchozí: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <Logo />
      <div className="bg-inverse p-6 text-inverse-foreground">
        <Logo />
      </div>
    </div>
  ),
}
