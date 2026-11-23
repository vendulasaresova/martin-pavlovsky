"use client";

import { useState } from "react";

import {
  deleteServiceType,
  updateServiceType,
} from "@/app/admin/services/actions";
import { FormSelect } from "@/design-system/molecules/form-select";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { Input } from "@/design-system/atoms/input";
import { Textarea } from "@/design-system/atoms/textarea";
import { toast } from "@/design-system/organisms/toast";
import { Field } from "@/design-system/molecules/field";

const CATEGORY_OPTIONS = [
  { value: "trenink", label: "Trénink" },
  { value: "vyziva", label: "Výživa" },
  { value: "regenerace", label: "Regenerace" },
  { value: "kineziotejping", label: "Kineziotejping" },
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
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" variant="outline" />}>
        Upravit
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Upravit službu</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
        >
          <SheetBody className="flex flex-col gap-4">
            <Field label="Název" htmlFor={`edit-service-name-${service.id}`}>
            <Input
              id={`edit-service-name-${service.id}`}
              name="name"
              defaultValue={service.name}
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategorie">
              <FormSelect
                name="category"
                defaultValue={service.category}
                placeholder="Vyber kategorii"
                className="w-full"
                options={CATEGORY_OPTIONS}
              />
            </Field>
            <Field label="Typ">
              <FormSelect
                name="mode"
                defaultValue={service.defaultMode}
                placeholder="Vyber typ"
                className="w-full"
                options={MODE_OPTIONS}
              />
            </Field>
          </div>
          <Field label="Cena (Kč)" htmlFor={`edit-service-price-${service.id}`}>
            <Input
              id={`edit-service-price-${service.id}`}
              name="priceKc"
              type="number"
              min="1"
              step="1"
              defaultValue={service.priceCents / 100}
              required
            />
          </Field>
          <Field label="Popis (nepovinné)" htmlFor={`edit-service-description-${service.id}`}>
            <Textarea
              id={`edit-service-description-${service.id}`}
              name="description"
              rows={2}
              defaultValue={service.description ?? ""}
            />
          </Field>
          </SheetBody>
          <SheetFooter className="sm:justify-between">
            <DeleteServiceButton
              serviceTypeId={service.id}
              onDeleted={() => setOpen(false)}
            />
            <Button type="submit" size="sm">Uložit</Button>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
