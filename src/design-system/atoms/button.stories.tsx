import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Check, ChevronRight } from "lucide-react"

import { Button } from "@/design-system/atoms/button"

const VARIANTS = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const

const meta = {
  title: "Atomy/Tlačítka/Button",
  component: Button,
  args: { children: "Uložit" },
  argTypes: {
    variant: { control: "select", options: [...VARIANTS, "attention", "inverse", "inverse-ghost"] },
    size: { control: "select", options: ["sm", "default", "xl"] },
    loading: { control: "boolean" },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Výchozí: Story = {}

export const Varianty: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
}

/**
 * Krok, který klient ještě musí udělat (vstupní anamnéza): hlavní tlačítko, které jednou za pár
 * sekund dvakrát rychle za sebou „ťukne“, jako tep; po 5 opakováních se uklidní. Nejvýš jedno na obrazovce; při omezení animací v systému nepulzuje.
 */
export const Upozornění: Story = {
  args: { variant: "attention", size: "xl", children: "Vyplnit vstupní anamnézu" },
}

/** Na tmavých pásech (CTA banner, patička). */
export const NaTmavémPásu: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-inverse p-6">
      <Button {...args} variant="inverse" size="xl">
        Domluvit úvodní setkání
      </Button>
      <Button {...args} variant="inverse-ghost" size="xl">
        Napsat na WhatsApp
      </Button>
    </div>
  ),
}

/** `sm` a `default` pro hustý admin, `xl` pro web a klientskou zónu. */
export const Velikosti: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {(["sm", "default", "xl"] as const).map((size) => (
        <Button key={size} {...args} size={size}>
          {size}
        </Button>
      ))}
    </div>
  ),
}

export const SIkonou: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      <Button {...args}>
        <Check />
        Potvrdit
      </Button>
      <Button {...args} variant="outline">
        Pokračovat
        <ChevronRight />
      </Button>
    </div>
  ),
}

/** `loading` zablokuje tlačítko a ukáže spinner. `loadingText` nahradí popisek. */
export const Načítání: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      <Button {...args} loading>
        Uložit
      </Button>
      <Button {...args} variant="outline" loading loadingText="Rezervuji…">
        Rezervovat
      </Button>
    </div>
  ),
}
