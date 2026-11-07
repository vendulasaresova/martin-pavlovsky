import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { toast, Toaster } from "@/design-system/organisms/toast"

const meta = { title: "Organismy/Toast", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Krátké oznámení v rohu po akci („Uloženo.“). Chyba, kterou je nutné vyřešit, patří do `Alert`. */
export const Výchozí: StoryObj = {
  render: () => (
    <div className="flex gap-2">
      <Toaster />
      <Button size="sm" variant="outline" onClick={() => toast.success("Uloženo.")}>
        Úspěch
      </Button>
      <Button size="sm" variant="outline" onClick={() => toast.error("Nepodařilo se uložit.")}>
        Chyba
      </Button>
    </div>
  ),
}
