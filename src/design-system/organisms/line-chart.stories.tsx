import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { LineChart } from "@/design-system/organisms/line-chart"

type Point = { date: string; weight: number; smm: number; fat: number }

const DATA: Point[] = [
  { date: "2026-06-16", weight: 78.5, smm: 30.1, fat: 24.0 },
  { date: "2026-07-01", weight: 77.9, smm: 30.3, fat: 23.1 },
  { date: "2026-07-15", weight: 77.2, smm: 30.4, fat: 22.4 },
  { date: "2026-08-01", weight: 76.4, smm: 30.6, fat: 21.5 },
  { date: "2026-08-20", weight: 75.1, smm: 30.8, fat: 20.6 },
  { date: "2026-09-05", weight: 73.6, smm: 30.9, fat: 19.4 },
]
const kg = (v: number) => `${v.toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} kg`

const meta = { title: "Organismy/LineChart", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Holá čára: bez mřížky a os, první a poslední datum pod ní, při najetí hodnota a svislá čára. */
export const JednaŘada: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <LineChart
        data={DATA}
        date={(p) => p.date}
        label="Vývoj hmotnosti"
        series={[{ key: "w", label: "Hmotnost", value: (p) => p.weight, format: kg }]}
        summary={(hovered) =>
          hovered ? <span className="font-semibold text-foreground">{kg(hovered.weight)}</span> : "−4,9 kg od prvního záznamu"
        }
      />
    </div>
  ),
}

/** S čárkovanou referencí (doporučený průběh) a legendou. */
export const SReferencí: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <LineChart
        data={DATA}
        date={(p) => p.date}
        label="Vývoj hmotnosti"
        legend
        series={[
          { key: "w", label: "Realita", value: (p) => p.weight, format: kg },
          { key: "t", label: "Doporučovaný průběh", style: "dashed", reference: true, format: kg, value: (_p, i) => 78.5 - i * 1.4 },
        ]}
      />
    </div>
  ),
}

/** Dvě měřené řady; bez souhrnu ukazuje legenda při najetí hodnoty. */
export const DvěŘady: StoryObj = {
  render: () => (
    <div className="max-w-sm">
      <LineChart
        data={DATA}
        date={(p) => p.date}
        label="Tělesné složení"
        size="lg"
        legend
        series={[
          { key: "smm", label: "Svalová hmota", value: (p) => p.smm, format: kg },
          { key: "fat", label: "Tuková hmota", value: (p) => p.fat, format: kg, style: "dashed" },
        ]}
      />
    </div>
  ),
}
