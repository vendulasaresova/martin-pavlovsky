import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/design-system/molecules/card"

const meta = {
  title: "Molekuly/Obsah/Card",
  component: Card,
  argTypes: {
    variant: { control: "select", options: ["default", "inverse"] },
    size: { control: "select", options: ["default", "sm"] },
    interactive: { control: "boolean" },
  },
  render: (args) => (
    <Card {...args} className="max-w-sm">
      <CardHeader>
        <CardTitle>Poznámky</CardTitle>
        <CardDescription>Jen pro tebe, klient je nevidí.</CardDescription>
        <CardAction>
          <Button size="sm" variant="outline">
            Upravit
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Problémy se štítnou žlázou, laktóza (mírná).</CardContent>
    </Card>
  ),
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

/** Jeden tvar všude: zaoblená, bez rámečku, od pozadí ji odliší bílá na tónovaném podkladu. */
export const Výchozí: Story = {}

/** Celá karta je odkaz: stín a nadzvednutí při najetí. Statická karta stín nikdy nemá. */
export const Klikací: Story = { args: { interactive: true } }

/** Tmavá zvýrazněná karta (souhrn na přehledu klienta, výzva k dotazníku). */
export const Inverzní: Story = { args: { variant: "inverse" } }

export const Malá: Story = { args: { size: "sm" } }
