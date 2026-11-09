import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { TabsNav } from "@/design-system/molecules/tabs-nav"

const meta = { title: "Molekuly/Obsah/TabsNav", component: TabsNav, tags: ["!autodocs"] } satisfies Meta
export default meta

/** Záložky jako odkazy: vzhled `Tabs`, ale zvolené zobrazení je v adrese (klientská zóna, Trénink). */
export const Vychozi: StoryObj = {
  name: "Výchozí",
  render: () => (
    <TabsNav
      aria-label="Zobrazení"
      items={[
        { label: "Tréninky", href: "#treninky", active: true },
        { label: "Moje plány", href: "#plany", active: false },
      ]}
    />
  ),
}
