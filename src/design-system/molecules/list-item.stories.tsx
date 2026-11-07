import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { CreditCard, Dumbbell } from "lucide-react"

import { Badge } from "@/design-system/atoms/badge"
import { Button } from "@/design-system/atoms/button"
import { IconChip } from "@/design-system/atoms/icon-chip"
import { ItemList, ListItem } from "@/design-system/molecules/list-item"
import { StatusBadge } from "@/design-system/molecules/status-badge"

const meta = { title: "Molekuly/Obsah/ListItem", tags: ["!autodocs"] } satisfies Meta

export default meta

const training = (
  <IconChip>
    <Dumbbell strokeWidth={1.5} />
  </IconChip>
)

/**
 * Klientská zóna: každý řádek vlastní karta (`ItemList variant="cards"`). Vlevo co to je, uprostřed
 * název a údaj, vpravo stav nebo akce, pod řádkem volitelně další obsah.
 */
export const Karty: StoryObj = {
  render: () => (
    <ItemList className="max-w-lg">
      <ListItem
        leading={training}
        title="11. listopadu"
        meta={<Badge variant="outline">Osobní trénink</Badge>}
        description="09:00–10:15"
        trailing={
          <Button variant="ghost" size="sm">
            Zrušit
          </Button>
        }
      >
        <div className="rounded-xl bg-chip px-3 py-2 text-sm italic">„Vezmi si boty na běh.“</div>
      </ListItem>
      <ListItem
        muted
        leading={training}
        title="4. listopadu"
        meta={<Badge variant="outline">Konzultace</Badge>}
        description="13:00–13:30"
        trailing={<StatusBadge status="cancelled" />}
      />
    </ItemList>
  ),
}

/** Admin: jedna karta s oddělovači (`variant="divided"`). Řádek s `href` je celý odkaz se šipkou. */
export const SOddělovači: StoryObj = {
  render: () => (
    <ItemList variant="divided" className="max-w-lg">
      {["asd", "Martin Pavlovský", "pokus"].map((name) => (
        <ListItem
          key={name}
          href="#"
          leading={
            <IconChip size="sm">
              <CreditCard strokeWidth={1.5} />
            </IconChip>
          }
          title={name}
          description="Nezaplaceno · Konzultace · 2 250 CZK"
        />
      ))}
    </ItemList>
  ),
}
