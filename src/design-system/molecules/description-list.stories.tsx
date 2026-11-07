import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { CalendarDays, MapPin, Ticket } from "lucide-react"

import { DescriptionList } from "@/design-system/molecules/description-list"

const meta = { title: "Molekuly/Obsah/DescriptionList", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Popisek nad hodnotou, ve dvou sloupcích (souhrn dotazníku). */
export const PodSebou: StoryObj = {
  render: () => (
    <DescriptionList
      columns={2}
      className="max-w-xl"
      items={[
        { label: "Zdravotní problémy", value: "Problémy se štítnou žlázou" },
        { label: "Alergie", value: "Žádné" },
        { label: "Intolerance", value: "Laktóza (mírná)" },
        { label: "Léky", value: "Euthyrox 50 mcg" },
      ]}
    />
  ),
}

/** Popisek vlevo, hodnota vpravo (částky, souhrn objednávky). */
export const VŘádku: StoryObj = {
  render: () => (
    <DescriptionList
      layout="inline"
      className="max-w-sm"
      items={[
        { label: "Balíček 5× konzultace", value: "2 250 Kč" },
        { label: "Sleva", value: "−250 Kč" },
        { label: "Celkem", value: "2 000 Kč", strong: true },
      ]}
    />
  ),
}

/** Ikona místo viditelného popisku (údaje přednášky). Popisek zůstává pro čtečky. */
export const SIkonami: StoryObj = {
  render: () => (
    <DescriptionList
      layout="icon"
      items={[
        { label: "Kdy", icon: <CalendarDays />, value: "čt 20. 11. 2026, 18:00–19:30" },
        { label: "Kde", icon: <MapPin />, value: "BlackField gym, nám. SNP" },
        { label: "Cena", icon: <Ticket />, value: "350 Kč", strong: true },
      ]}
    />
  ),
}
