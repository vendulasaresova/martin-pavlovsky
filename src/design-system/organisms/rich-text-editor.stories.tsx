import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Field } from "@/design-system/molecules/field"
import { RichTextEditor } from "@/design-system/organisms/rich-text-editor"

const meta = { title: "Organismy/RichTextEditor", tags: ["!autodocs"] } satisfies Meta

export default meta

/** Formátovaný text (tučně, kurzíva, odrážky). Odesílá HTML skrytým polem `name`. */
export const Výchozí: StoryObj = {
  render: () => (
    <div className="max-w-md">
      <Field label="Poznámka">
        <RichTextEditor name="notes" placeholder="Rychlý zápis…" />
      </Field>
    </div>
  ),
}
