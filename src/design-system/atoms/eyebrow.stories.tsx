import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Eyebrow } from "@/design-system/atoms/eyebrow"

const meta = {
  title: "Atomy/Text a navigace/Eyebrow",
  component: Eyebrow,
  args: { children: "Výživa" },
} satisfies Meta<typeof Eyebrow>

export default meta

export const Výchozí: StoryObj<typeof meta> = {}

/** Malý nadpis velkými písmeny nad titulkem sekce, panelu nebo stránky. */
export const NadNadpisem: StoryObj<typeof meta> = {
  render: (args) => (
    <div className="flex flex-col gap-1">
      <Eyebrow {...args} />
      <h2 className="text-2xl font-medium tracking-tight">Jídelníček na míru</h2>
    </div>
  ),
}
