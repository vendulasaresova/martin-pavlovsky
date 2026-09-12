"use client";

import { useState } from "react";

import { updateClientDetails } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EditClientDialog({
  client,
}: {
  client: { id: string; name: string; email: string; phone: string | null };
}) {
  const [open, setOpen] = useState(false);
  const action = updateClientDetails.bind(null, client.id);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        Upravit údaje
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upravit údaje klienta</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-client-name">Jméno</Label>
            <Input
              id="edit-client-name"
              name="name"
              defaultValue={client.name}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-client-email">E-mail</Label>
            <Input
              id="edit-client-email"
              name="email"
              type="email"
              defaultValue={client.email}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-client-phone">Telefon</Label>
            <Input
              id="edit-client-phone"
              name="phone"
              type="tel"
              defaultValue={client.phone ?? ""}
            />
          </div>
          <DialogFooter>
            <Button type="submit" size="sm">Uložit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
