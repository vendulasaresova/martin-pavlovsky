import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { ListItem } from "@/design-system/molecules/list-item"
import { ShowMoreList } from "@/design-system/molecules/show-more-list"

const meta = { title: "Molekuly/Obsah/ShowMoreList", component: ShowMoreList, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

const TERMS = ["4. listopadu", "28. října", "21. října", "14. října", "7. října", "30. září"]

/** Prvních pár položek a pod nimi „Zobrazit další“. Pro delší historii, ne pro hlavní obsah. */
export const Výchozí: Story = {
  render: () => (
    <div className="max-w-lg">
      <ShowMoreList
        items={TERMS}
        initialCount={3}
        itemList="cards"
        renderItem={(d) => <ListItem key={d} title={d} description="Osobní trénink · 09:00" muted />}
      />
    </div>
  ),
}
