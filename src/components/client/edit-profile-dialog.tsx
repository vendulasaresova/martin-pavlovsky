"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { updateMyProfile } from "@/app/client/actions";
import { Avatar } from "@/design-system/atoms/avatar";
import { Button } from "@/design-system/atoms/button";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";

export function EditProfileDialog({
  client,
}: {
  client: { name: string; phone: string | null; avatarUrl: string | null };
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button type="button" size="xl" variant="outline" />}>
        <Pencil />
        Upravit profil
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Upravit profil</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async (formData) => {
            await updateMyProfile(formData);
            setOpen(false);
          }}
        >
          <SheetBody className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={client.name} src={client.avatarUrl} size="md" />
            <Field label="Fotka" htmlFor="edit-profile-avatar" className="flex-1">
              <Input
                id="edit-profile-avatar"
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
              />
            </Field>
          </div>
          <Field label="Jméno" htmlFor="edit-profile-name">
            <Input id="edit-profile-name" name="name" defaultValue={client.name} required />
          </Field>
          <Field label="Telefon" htmlFor="edit-profile-phone">
            <Input
              id="edit-profile-phone"
              name="phone"
              type="tel"
              defaultValue={client.phone ?? ""}
              placeholder="Volitelné"
            />
          </Field>
          </SheetBody>
          <SheetFooter>
            <SubmitButton size="xl" />
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
