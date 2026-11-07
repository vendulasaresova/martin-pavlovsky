import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Users } from "lucide-react"

import { Tile } from "@/design-system/molecules/tile"

const meta = {
  title: "Molekuly/Obsah/Tile",
  component: Tile,
  args: {
    title: "Aktivní klienti",
    icon: Users,
    href: "/admin/clients",
    children: (
      <>
        <span className="text-2xl font-semibold tracking-tight">12</span>
        <span className="text-xs text-muted-foreground">z 15 celkem</span>
      </>
    ),
  },
} satisfies Meta<typeof Tile>

export default meta

/** Rozcestník: ikona, název a šipka nahoře, obsah dole. Celá dlaždice je odkaz. */
export const Výchozí: StoryObj<typeof meta> = { render: (args) => <div className="max-w-xs"><Tile {...args} /></div> }
