import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { CalendarCheck, Lock } from "lucide-react"

import { LinkButton } from "@/design-system/atoms/link-button"
import { EmptyState } from "@/design-system/molecules/empty-state"

const meta = {
  title: "Molekuly/Zpětná vazba/EmptyState",
  component: EmptyState,
  args: { children: "Zatím žádná měření." },
  argTypes: { variant: { control: "select", options: ["inline", "card"] } },
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

/** Jedna tichá věta na místě prázdného seznamu. Výchozí, hlavně v adminu. */
export const Věta: Story = {}

/** Samostatná karta na místě chybějícího seznamu. */
export const Karta: Story = {
  args: { variant: "card", children: "Momentálně není naplánovaná žádná přednáška ani workshop." },
}

/** Karta s ikonou, nadpisem a dalším krokem. */
export const KartaSAkcí: Story = {
  args: {
    variant: "card",
    icon: <CalendarCheck strokeWidth={1.5} />,
    title: "Žádný další termín",
    children: "Poslední trénink byl před 5 dny. Domluvíme další?",
    action: (
      <LinkButton href="/client/terminy" size="xl">
        Domluvit termín
      </LinkButton>
    ),
  },
}

/** Zamčená sekce. */
export const Zamčeno: Story = {
  args: {
    variant: "card",
    icon: <Lock strokeWidth={1.5} />,
    title: "InBody grafy",
    children: "Odemknou se po prvním InBody měření.",
  },
}
