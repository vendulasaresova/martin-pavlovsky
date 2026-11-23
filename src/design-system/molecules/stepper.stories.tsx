import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"
import { Clock, Coffee, HeartPulse, Target, User } from "lucide-react"

import { Stepper } from "@/design-system/molecules/stepper"

const STEPS = [
  { label: "Základní údaje", icon: <User /> },
  { label: "Co chceš změnit?", icon: <Target /> },
  { label: "Jak jsi na tom zdravotně?", icon: <HeartPulse /> },
  { label: "Jak vypadá tvůj den?", icon: <Clock /> },
  { label: "Káva, alkohol, kouření", icon: <Coffee /> },
]

const meta = {
  title: "Molekuly/Navigace/Stepper",
  component: Stepper,
  args: { steps: STEPS, current: 2 },
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

/** Kroky formuláře v řadě nahoře: hotové černé s fajfkou, aktuální černý s ikonou, další břidlicové s ikonou. Název kroku v tooltipu. */
export const Výchozí: Story = {}

/** Na hotový krok jde kliknout a vrátit se na něj. */
function ClickableStepper() {
  const [current, setCurrent] = useState(3)
  return <Stepper steps={STEPS} current={current} onStepClick={setCurrent} />
}

export const SNávratem: Story = {
  name: "S návratem",
  render: () => <ClickableStepper />,
}
