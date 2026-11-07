import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { FilterBar, FilterSelect } from "@/design-system/molecules/filter-bar"

const meta = {
  title: "Molekuly/Formulář/FilterBar",
  component: FilterBar,
  tags: ["!autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj

function Demo() {
  const [service, setService] = useState("all")
  const [year, setYear] = useState("all")
  return (
    <FilterBar aria-label="Filtr plateb">
      <FilterSelect
        label="Služba"
        allValue="all"
        value={service}
        onValueChange={setService}
        options={[
          { value: "all", label: "Všechny" },
          { value: "konzultace", label: "Konzultace" },
          { value: "trenink", label: "Osobní trénink" },
        ]}
      />
      <FilterSelect
        label="Období"
        allValue="all"
        value={year}
        onValueChange={setYear}
        options={[
          { value: "all", label: "Vše" },
          { value: "2026", label: "2026" },
        ]}
      />
    </FilterBar>
  )
}

/**
 * Jediný vzhled filtrů v celé aplikaci: řada tichých pilulek (`FilterSelect`). Dokud filtr nic
 * nezužuje, je šedý; po výběru jemně podbarvený, nikdy tmavý: filtr není primární akce. Filtr
 * přidávej jen tam, kde seznam opravdu potřebuje zúžit.
 */
export const Výchozí: Story = { render: () => <Demo /> }
