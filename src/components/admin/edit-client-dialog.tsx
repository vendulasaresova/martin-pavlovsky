"use client";

import { useState } from "react";

import { updateClientDetails } from "@/app/admin/clients/actions";
import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";

export function EditClientDialog({
  client,
}: {
  client: { id: string; name: string; email: string; phone: string | null };
}) {
  const [open, setOpen] = useState(false);
  const action = updateClientDetails.bind(null, client.id);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" variant="outline" />}>
        Upravit údaje
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Upravit údaje klienta</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
        >
          <SheetBody className="flex flex-col gap-4">
            <Field label="Jméno" htmlFor="edit-client-name">
            <Input
              id="edit-client-name"
              name="name"
              defaultValue={client.name}
              required
            />
          </Field>
          <Field label="E-mail" htmlFor="edit-client-email">
            <Input
              id="edit-client-email"
              name="email"
              type="email"
              defaultValue={client.email}
              required
            />
          </Field>
          <Field label="Telefon" htmlFor="edit-client-phone">
            <Input
              id="edit-client-phone"
              name="phone"
              type="tel"
              defaultValue={client.phone ?? ""}
            />
          </Field>
          </SheetBody>
          <SheetFooter>
            <Button type="submit" size="sm">Uložit</Button>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
