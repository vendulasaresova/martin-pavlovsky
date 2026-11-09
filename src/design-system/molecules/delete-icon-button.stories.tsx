import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { DeleteIconButton } from "@/design-system/molecules/delete-icon-button"

const meta = { title: "Molekuly/Zpětná vazba/DeleteIconButton", component: DeleteIconButton, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Ikona koše s potvrzením. Smazání se provede až po potvrzení v dialogu. */
export const Výchozí: Story = {
  render: () => (
    <DeleteIconButton label="Smazat plán" confirmMessage="Opravdu smazat tréninkový plán? Tohle nejde vrátit." onDelete={async () => {}} />
  ),
}
