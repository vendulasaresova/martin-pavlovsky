import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { Trash2 } from "lucide-react"

import { Button } from "@/design-system/atoms/button"
import { IconButton } from "@/design-system/atoms/icon-button"
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/design-system/organisms/dialog"

const meta = { title: "Organismy/Dialog", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Okno uprostřed pro krátkou věc, kterou si přečteš a zavřeš. Formulář patří do `Sheet`. */
export const Okno: StoryObj = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Detail skóre</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Skóre formy</DialogTitle>
          <DialogDescription>71 bodů ze 100, o 19 víc než při prvním měření.</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  ),
}

/**
 * „Opravdu?“ před nevratnou akcí. Čtečka ho ohlásí jako výstrahu a nezavře se kliknutím vedle,
 * jen volbou nebo klávesou Escape.
 */
export const Potvrzení: StoryObj = {
  render: () => (
    <ConfirmDialog
      trigger={<IconButton aria-label="Smazat měření" />}
      title="Opravdu smazat toto měření?"
      confirmLabel="Smazat"
      onConfirm={() => new Promise((resolve) => setTimeout(resolve, 800))}
    >
      <Trash2 />
    </ConfirmDialog>
  ),
}
