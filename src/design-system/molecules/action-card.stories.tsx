import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { ClipboardList, ShoppingBag } from "lucide-react"

import { Button } from "@/design-system/atoms/button"
import { LinkButton } from "@/design-system/atoms/link-button"
import { ActionCard } from "@/design-system/molecules/action-card"

const meta = { title: "Molekuly/Zpětná vazba/ActionCard", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Výzva: ikona, co a proč jednou větou, tlačítko (na počítači vpravo, na mobilu pod textem). */
export const Výchozí: StoryObj = {
  render: () => (
    <ActionCard
      className="max-w-2xl"
      icon={<ShoppingBag strokeWidth={1.5} />}
      title="Chceš přidat další službu?"
      description="Nutriční nebo tréninkový plán, balíček konzultací, masáž. Objednáš si to rovnou tady."
      action={
        <LinkButton href="#" size="xl" variant="outline">
          Zobrazit nabídku
        </LinkButton>
      }
    />
  ),
}

/** Tmavá varianta jen pro to jediné, co blokuje všechno ostatní (dotazník na začátku). */
export const Inverzní: StoryObj = {
  render: () => (
    <ActionCard
      className="max-w-2xl"
      variant="inverse"
      icon={<ClipboardList strokeWidth={1.5} />}
      title="Ještě jsme spolu nezačali"
      description="Vyplň krátký dotazník o sobě, podle něj ti sestavím první plán."
      action={
        <Button size="xl" variant="secondary">
          Vyplnit dotazník
        </Button>
      }
    />
  ),
}
