import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Badge } from "@/design-system/atoms/badge"

const meta = {
  title: "Atomy/Štítky a ikony/Badge",
  component: Badge,
  args: { children: "Zaplaceno" },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "secondary", "outline", "muted", "success", "warning", "destructive", "brand"],
    },
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Výchozí: Story = { args: { variant: "outline" } }

export const Neutrální: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge>default</Badge>
      <Badge variant="secondary">secondary</Badge>
      <Badge variant="outline">Čeká na platbu</Badge>
      <Badge variant="muted">Zrušeno</Badge>
    </div>
  ),
}

/** Stav má vždy barvu a text. Sjednocené mapování stavů přinese molekula `StatusBadge`. */
export const Stavy: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant="success">Zaplaceno</Badge>
      <Badge variant="warning">Čeká na potvrzení</Badge>
      <Badge variant="destructive">Čeká na vrácení</Badge>
    </div>
  ),
}

/** Červená značky: výjimečně a záměrně, nikdy jako výchozí. */
export const Značka: Story = { args: { variant: "brand", children: "Doporučujeme" } }

/** Zastaralé, nepoužívat v novém kódu. `wine` je mimo klientskou zónu černá, v ní červená. */
export const Zastaralé: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant="wine">wine</Badge>
    </div>
  ),
}
