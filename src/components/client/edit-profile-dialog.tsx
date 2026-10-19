"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { updateMyProfile } from "@/app/client/actions";
import { AvatarCircle } from "@/components/client/avatar-circle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EditProfileDialog({
  client,
}: {
  client: { name: string; phone: string | null; avatarUrl: string | null };
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" size="xl" variant="outline" />}>
        <Pencil />
        Upravit profil
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upravit profil</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await updateMyProfile(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex items-center gap-4">
            <AvatarCircle client={client} size="lg" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="edit-profile-avatar">Fotka</Label>
              <Input
                id="edit-profile-avatar"
                name="avatar"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-profile-name">Jméno</Label>
            <Input id="edit-profile-name" name="name" defaultValue={client.name} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-profile-phone">Telefon</Label>
            <Input
              id="edit-profile-phone"
              name="phone"
              type="tel"
              defaultValue={client.phone ?? ""}
              placeholder="Volitelné"
            />
          </div>
          <DialogFooter>
            <Button type="submit" size="xl">
              Uložit
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
