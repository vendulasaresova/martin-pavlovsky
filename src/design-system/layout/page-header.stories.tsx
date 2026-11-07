import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Badge } from "@/design-system/atoms/badge"
import { LinkButton } from "@/design-system/atoms/link-button"
import { PageHeader } from "@/design-system/layout/page-header"

const meta = {
  title: "Kostra/PageHeader",
  component: PageHeader,
  args: { title: "Termíny" },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

/** Vršek stránky. Jediný `<h1>` na stránce (`text-h1`). */
export const Výchozí: Story = {}

export const SAkcemi: Story = {
  args: {
    title: "Klienti",
    actions: (
      <LinkButton href="/admin/clients/new" size="sm">
        + Nový klient
      </LinkButton>
    ),
  },
}

export const SeZpětnýmOdkazem: Story = {
  args: { title: "Platby", back: { href: "/client", label: "Přehled" } },
}

export const KompletníHlavička: Story = {
  args: {
    eyebrow: "Klient",
    back: { href: "/admin/clients", label: "Klienti" },
    title: "Vstupní dotazník",
    meta: <Badge variant="outline">vyplnil klient 10. června 2026</Badge>,
    description: "Odpovědi z úvodního dotazníku. Uloží se po kliknutí na Uložit.",
    actions: (
      <LinkButton href="#" size="sm" variant="outline">
        Tisk
      </LinkButton>
    ),
  },
}
