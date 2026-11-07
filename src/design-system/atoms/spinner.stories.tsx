import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Spinner } from "@/design-system/atoms/spinner"

const meta = {
  title: "Atomy/Štítky a ikony/Spinner",
  component: Spinner,
} satisfies Meta<typeof Spinner>

export default meta

/** Samostatné načítání (čtečka ohlásí „Načítání“). V tlačítku místo něj použij `Button loading`. */
export const Výchozí: StoryObj<typeof meta> = {}
