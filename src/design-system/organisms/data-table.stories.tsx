import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DataTable } from "@/design-system/organisms/data-table"

const WEIGHTS = [
  ["7. 9. 2026", "73,6 kg", "Cítí se skvěle"],
  ["31. 8. 2026", "73,9 kg", "—"],
  ["24. 8. 2026", "74,3 kg", "—"],
  ["17. 8. 2026", "74,8 kg", "Po dovolené"],
  ["10. 8. 2026", "75,1 kg", "—"],
]

const meta = {
  title: "Organismy/DataTable",
  component: DataTable,
  args: {
    caption: "Historie vážení",
    columns: ["Datum", "Hmotnost", { header: "Poznámka", align: "start", muted: true }],
    rows: WEIGHTS.map(([date, kg, note]) => ({ key: date, cells: [date, kg, note] })),
  },
} satisfies Meta<typeof DataTable>

export default meta
type Story = StoryObj<typeof meta>

/** Popisek vlevo, čísla vpravo v tabulkových číslicích. */
export const Výchozí: Story = {}

/**
 * Jen pár nejnovějších řádků, starší za „Zobrazit starší“. Skryté řádky zůstávají v tabulce
 * (neviditelné), takže sloupce po rozbalení neposkočí.
 */
export const SeStaršímiŘádky: Story = { args: { initialVisible: 3, history: true } }
