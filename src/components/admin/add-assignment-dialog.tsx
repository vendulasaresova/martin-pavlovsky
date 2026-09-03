"use client";

import { useState } from "react";

import { createAssignment } from "@/app/admin/clients/actions";
import { FormSelect } from "@/components/admin/form-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

function formatPrice(priceCents: number) {
  return `${(priceCents / 100).toLocaleString("cs-CZ")} Kč`;
}

export function AddAssignmentDialog({
  clientId,
  services,
}: {
  clientId: string;
  services: { id: string; name: string; priceCents: number }[];
}) {
  const [open, setOpen] = useState(false);
  const action = createAssignment.bind(null, clientId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Přidat službu
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Přidat službu</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label>Služba</Label>
            <FormSelect
              name="serviceTypeId"
              placeholder="Vyberte službu"
              className="w-full"
              options={services.map((service) => ({
                value: service.id,
                label: `${service.name} — ${formatPrice(service.priceCents)}`,
              }))}
            />
          </div>
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
