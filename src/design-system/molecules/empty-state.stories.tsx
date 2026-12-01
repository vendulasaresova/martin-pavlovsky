import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { CalendarCheck, Lock, Scale } from "lucide-react"

import { LinkButton } from "@/design-system/atoms/link-button"
import { EmptyState } from "@/design-system/molecules/empty-state"

const meta = {
  title: "Molekuly/Zpětná vazba/EmptyState",
  component: EmptyState,
  args: { children: "Zatím žádná měření." },
  argTypes: { variant: { control: "select", options: ["inline", "card", "placeholder", "pending"] } },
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

/** Prázdný widget (graf bez dat): ikona, nadpis a věta uprostřed karty, ve které už je. */
export const Widget: Story = {
  render: (args) => (
    <div className="max-w-sm rounded-card bg-card">
      <EmptyState {...args} />
    </div>
  ),
  args: {
    variant: "placeholder",
    icon: <Scale strokeWidth={1.5} />,
    title: "Tady uvidíš svou hmotnost",
    children: "Graf se ukáže po prvním vážení.",
  },
}

/** Something being prepared for the client: the slate card with an hourglass, everywhere the same. */
export const PripravujeSe: Story = {
  name: "Připravuje se",
  args: {
    variant: "pending",
    title: "Plán připravuju",
    children: "Až bude hotový, dám ti vědět e-mailem a najdeš ho přesně tady.",
  },
}
