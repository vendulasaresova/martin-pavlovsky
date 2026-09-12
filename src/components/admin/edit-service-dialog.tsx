"use client";

import { useState } from "react";

import {
  deleteServiceType,
  updateServiceType,
} from "@/app/admin/services/actions";
import { FormSelect } from "@/components/admin/form-select";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

const CATEGORY_OPTIONS = [
  { value: "trenink", label: "Trénink" },
  { value: "vyziva", label: "Výživa" },
  { value: "regenerace", label: "Regenerace" },
];

const MODE_OPTIONS = [
  { value: "cyclic", label: "Cyklická (opakovaný plán)" },
  { value: "reactive", label: "Reaktivní (jednorázové sezení)" },
];

function DeleteServiceButton({
  serviceTypeId,
  onDeleted,
}: {
  serviceTypeId: string;
  onDeleted: () => void;
}) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="destructive" size="sm" />}
      title="Opravdu smazat tuto službu?"
      confirmLabel="Smazat"
      onConfirm={async () => {
        // Only reached if deleteServiceType *didn't* redirect (i.e. it
        // succeeded, or hit a validation branch with no redirect at all —
        // here that means success), so it's safe to close unconditionally.
        await deleteServiceType(serviceTypeId);
        onDeleted();
        toast.success("Služba smazána.");
      }}
    >
      Smazat
    </ConfirmDialog>
  );
}

export function EditServiceDialog({
  service,
}: {
  service: {
    id: string;
    name: string;
    category: string;
    defaultMode: string;
    description: string | null;
    priceCents: number;
  };
}) {
  const [open, setOpen] = useState(false);
  const action = updateServiceType.bind(null, service.id);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        Upravit
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upravit službu</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`edit-service-name-${service.id}`}>Název</Label>
            <Input
              id={`edit-service-name-${service.id}`}
              name="name"
              defaultValue={service.name}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Kategorie</Label>
              <FormSelect
                name="category"
                defaultValue={service.category}
                placeholder="Vyberte kategorii"
                className="w-full"
                options={CATEGORY_OPTIONS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Typ</Label>
              <FormSelect
                name="mode"
                defaultValue={service.defaultMode}
                placeholder="Vyberte typ"
                className="w-full"
                options={MODE_OPTIONS}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`edit-service-price-${service.id}`}>Cena (Kč)</Label>
            <Input
              id={`edit-service-price-${service.id}`}
              name="priceKc"
              type="number"
              min="1"
              step="1"
              defaultValue={service.priceCents / 100}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`edit-service-description-${service.id}`}>
              Popis (nepovinné)
            </Label>
            <Textarea
              id={`edit-service-description-${service.id}`}
              name="description"
              rows={2}
              defaultValue={service.description ?? ""}
            />
          </div>
          <DialogFooter className="sm:justify-between">
            <DeleteServiceButton
              serviceTypeId={service.id}
              onDeleted={() => setOpen(false)}
            />
            <Button type="submit" size="sm">Uložit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
