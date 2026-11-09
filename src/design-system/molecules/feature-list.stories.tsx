import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { FeatureList } from "@/design-system/molecules/feature-list"

const meta = { title: "Molekuly/Obsah/FeatureList", component: FeatureList, tags: ["!autodocs"] } satisfies Meta
export default meta

const ITEMS = ["6 konzultací celkem", "InBody měření v ceně každé konzultace", "Kontrola zhruba jednou za tři týdny"]

/** Co služba obsahuje: řádky s fajfkou. Výchozí pro pás webu, `sm` uvnitř karty. */
export const Velikosti: StoryObj = {
  render: () => (
    <div className="flex max-w-md flex-col gap-8">
      <FeatureList items={ITEMS} />
      <FeatureList items={ITEMS} size="sm" />
    </div>
  ),
}
