import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { BackLink } from "@/design-system/atoms/back-link"

const meta = {
  title: "Atomy/Text a navigace/BackLink",
  component: BackLink,
  args: { href: "/client", children: "Přehled" },
} satisfies Meta<typeof BackLink>

export default meta

export const Výchozí: StoryObj<typeof meta> = {}

/** „Zpět na …“ nad nadpisem stránky, vede o úroveň výš. Text je název cíle. */
export const NadNadpisem: StoryObj<typeof meta> = {
  render: (args) => (
    <div className="flex flex-col gap-2">
      <BackLink {...args} />
      <h1 className="text-2xl font-medium tracking-tight">Platby</h1>
    </div>
  ),
}
