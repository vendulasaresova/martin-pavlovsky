import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Skeleton } from "@/design-system/atoms/skeleton"

const meta = {
  title: "Atomy/Struktura/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>

export default meta

/** Zástupný tvar, dokud se obsah načítá. Napodobuje tvar toho, co přijde. */
export const Řádek: StoryObj<typeof meta> = {
  render: () => (
    <div className="flex max-w-sm items-center gap-3">
      <Skeleton className="size-10 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  ),
}
