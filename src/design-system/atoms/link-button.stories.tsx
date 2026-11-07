import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { ChevronRight } from "lucide-react"

import { LinkButton } from "@/design-system/atoms/link-button"

const meta = {
  title: "Atomy/Tlačítka/LinkButton",
  component: LinkButton,
  args: { href: "/rezervace", children: "Rezervovat termín", size: "xl" },
  argTypes: {
    variant: { control: "select", options: ["default", "outline", "ghost", "inverse", "inverse-ghost"] },
    size: { control: "select", options: ["sm", "default", "lg", "xl"] },
  },
} satisfies Meta<typeof LinkButton>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Odkaz vzhledu tlačítka. Interní cesty přes next/link, `http(s)` se otevře v novém panelu.
 * Na webu ho používá `SiteButton` (velikost xl, `cta` pro analytiku, na mobilu na celou šířku).
 */
export const Výchozí: Story = {}

export const SeŠipkou: Story = {
  args: { variant: "outline", children: (<>Celý detail služby<ChevronRight className="size-4" /></>) },
}

export const Externí: Story = {
  args: { href: "https://wa.me/420000000000", variant: "ghost", children: "Napsat na WhatsApp" },
}
