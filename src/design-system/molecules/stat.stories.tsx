import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Card, CardContent } from "@/design-system/molecules/card"
import { Stat, StatGroup } from "@/design-system/molecules/stat"

const meta = { title: "Molekuly/Obsah/Stat", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Číslo s popiskem. Víc vedle sebe: `StatGroup`. */
export const Výchozí: StoryObj = {
  render: () => (
    <Card className="max-w-lg">
      <CardContent>
        <StatGroup>
          <Stat value="0 Kč" label="tento měsíc · 0 plateb" />
          <Stat value="12 140 Kč" label="celkem přijato" />
          <Stat value="7 900 Kč" label="nezaplaceno · 3 služby" />
        </StatGroup>
      </CardContent>
    </Card>
  ),
}

/** Velký souhrn na tmavé kartě (přehled klienta). Barvy se přizpůsobí samy. */
export const NaTmavéKartě: StoryObj = {
  render: () => (
    <Card variant="inverse" className="max-w-lg">
      <CardContent>
        <StatGroup>
          <Stat size="lg" value={60} label="dní v programu" />
          <Stat size="lg" value={0} label="tréninků tento měsíc" caption="−4 oproti minulému měsíci" />
          <Stat size="lg" value={7} label="celkem absolvováno" />
        </StatGroup>
      </CardContent>
    </Card>
  ),
}
