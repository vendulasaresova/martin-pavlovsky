import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Field } from "@/design-system/molecules/field"
import { FileDropzone } from "@/design-system/molecules/file-dropzone"

const meta = { title: "Molekuly/Formulář/FileDropzone", component: FileDropzone, tags: ["!autodocs"] } satisfies Meta
export default meta
type Story = StoryObj

/** Nahrání souboru přetažením nebo kliknutím (InBody report). Soubor se odešle s formulářem. */
export const Výchozí: Story = {
  render: () => (
    <div className="max-w-md">
      <Field label="Report z InBody (nepovinné)">
        <FileDropzone id="report" name="report" accept="application/pdf,image/*" maxBytes={10 * 1024 * 1024} hint="PDF nebo fotka, nejvýš 10 MB" />
      </Field>
    </div>
  ),
}
