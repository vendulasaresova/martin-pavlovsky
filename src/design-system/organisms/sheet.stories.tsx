import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { Button } from "@/design-system/atoms/button"
import { Eyebrow } from "@/design-system/atoms/eyebrow"
import { Input } from "@/design-system/atoms/input"
import { Textarea } from "@/design-system/atoms/textarea"
import { Field } from "@/design-system/molecules/field"
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet"

const meta = { title: "Organismy/Sheet", tags: ["!autodocs"] } satisfies Meta

export default meta

function FormSheet() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>+ Přidat službu</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <Eyebrow>Služby</Eyebrow>
          <SheetTitle>Přidat službu</SheetTitle>
          <SheetDescription>Objeví se v nabídce na webu i v klientské zóně.</SheetDescription>
        </SheetHeader>
        <SheetForm onSubmit={(event) => event.preventDefault()}>
          <SheetBody className="flex flex-col gap-4">
            <Field label="Název">
              <Input name="name" />
            </Field>
            <Field label="Cena (Kč)">
              <Input name="price" inputMode="numeric" />
            </Field>
            <Field label="Popis (nepovinné)">
              <Textarea name="description" />
            </Field>
          </SheetBody>
          <SheetFooter>
            <Button type="submit" size="sm">
              Přidat
            </Button>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  )
}

/**
 * Panel přes stránku: na počítači zprava, na mobilu zespodu (`side="responsive"`, výchozí).
 * Nahoře `SheetHeader`, uprostřed `SheetBody` (posouvá se), **akční tlačítka vždy dole
 * v `SheetFooter`**. Formulář obalí tělo i patičku (`SheetForm`), aby tlačítko v patičce
 * formulář odeslalo. Klikni na tlačítko.
 */
export const Formulář: StoryObj = { render: () => <FormSheet /> }
