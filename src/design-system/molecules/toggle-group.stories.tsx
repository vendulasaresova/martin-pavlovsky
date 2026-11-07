import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Banknote, CreditCard } from "lucide-react"

import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group"

const meta = {
  title: "Molekuly/Formulář/ToggleGroup",
  component: ToggleGroup,
  tags: ["!autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj

function Single({ variant }: { variant: "chip" | "segmented" | "card" }) {
  const [value, setValue] = useState("trenink")
  return (
    <ToggleGroup variant={variant} aria-label="Kategorie" value={value} onValueChange={setValue}>
      <ToggleGroupItem value="trenink">Trénink</ToggleGroupItem>
      <ToggleGroupItem value="vyziva">Výživa</ToggleGroupItem>
      <ToggleGroupItem value="masaz">Masáž</ToggleGroupItem>
    </ToggleGroup>
  )
}

/**
 * Výběr jedné možnosti (`type="single"`, výchozí): šipky přesouvají volbu, čtečka ji hlásí jako
 * přepínač. Vybraná volba má barvu „vybráno“.
 */
export const Čipy: Story = { render: () => <Single variant="chip" /> }

/** Přepínání mezi zobrazeními. Pro odkazy v URL použij `toggleGroupItemVariants` na `<Link>`. */
export const Segmentovaný: Story = { render: () => <Single variant="segmented" /> }

function CardsDemo() {
  const [value, setValue] = useState("weight")
  return (
    <ToggleGroup variant="card" aria-label="Typ měření" value={value} onValueChange={setValue} className="max-w-sm grid-cols-2">
      <ToggleGroupItem value="weight" className="justify-center font-medium">
        Vážení doma
      </ToggleGroupItem>
      <ToggleGroupItem value="inbody" className="justify-center font-medium">
        InBody
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

/** Karty: větší volby, i s bohatším obsahem. */
export const Karty: Story = { render: () => <CardsDemo /> }

function IconsDemo() {
  const [value, setValue] = useState("full")
  return (
    <ToggleGroup variant="segmented" aria-label="Kolik zaplatit" value={value} onValueChange={setValue} className="w-full max-w-md">
      <ToggleGroupItem value="full" className="flex-1 px-3 py-2">
        <CreditCard strokeWidth={1.75} />
        Celou částku
      </ToggleGroupItem>
      <ToggleGroupItem value="deposit" className="flex-1 px-3 py-2">
        <Banknote strokeWidth={1.75} />
        Zálohu 200 Kč
      </ToggleGroupItem>
    </ToggleGroup>
  )
}

/** S ikonami, na celou šířku. */
export const SIkonami: Story = { render: () => <IconsDemo /> }

function FilterDemo() {
  const [value, setValue] = useState(["trenink", "vyziva", "masaz"])
  return (
    <ToggleGroup type="multiple" aria-label="Filtr kategorií" value={value} onValueChange={setValue}>
      <ToggleGroupItem value="trenink">Trénink</ToggleGroupItem>
      <ToggleGroupItem value="vyziva">Výživa</ToggleGroupItem>
      <ToggleGroupItem value="masaz">Masáž</ToggleGroupItem>
    </ToggleGroup>
  )
}

/** Více voleb najednou (`type="multiple"`), např. filtr. Vzhled `filter`: zapnuto = jemná výplň s malou fajfkou, vypnuto = šedý text. Žádná tmavá výplň, filtry nejsou primární akce. */
export const Filtr: Story = { render: () => <FilterDemo /> }

function InverseDemo() {
  const [value, setValue] = useState("60")
  return (
    <div className="rounded-2xl bg-inverse p-6">
      <ToggleGroup tone="inverse" aria-label="Délka masáže" value={value} onValueChange={setValue}>
        <ToggleGroupItem value="30">30 minut</ToggleGroupItem>
        <ToggleGroupItem value="60">60 minut</ToggleGroupItem>
        <ToggleGroupItem value="90">90 minut</ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}

/** Čipy na tmavém pásu (`tone="inverse"`), např. délka masáže na /rezervace. */
export const NaTmavémPásu: Story = { render: () => <InverseDemo /> }
