"use client";

import { createServiceType } from "@/app/admin/services/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { FormSelect } from "@/components/admin/form-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const CATEGORY_OPTIONS = [
  { value: "trenink", label: "Trénink" },
  { value: "vyziva", label: "Výživa" },
  { value: "regenerace", label: "Regenerace" },
];

const MODE_OPTIONS = [
  { value: "cyclic", label: "Cyklická (opakovaný plán)" },
  { value: "reactive", label: "Reaktivní (jednorázové sezení)" },
];

export function AddServiceDialog() {
  return (
    <FormDialog
      trigger="+ Přidat službu"
      triggerVariant="default"
      title="Přidat službu"
      action={createServiceType}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-service-name">Název</Label>
        <Input id="add-service-name" name="name" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="add-service-category">Kategorie</Label>
          <FormSelect
            id="add-service-category"
            name="category"
            placeholder="Vyberte kategorii"
            className="w-full"
            options={CATEGORY_OPTIONS}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="add-service-mode">Typ</Label>
          <FormSelect
            id="add-service-mode"
            name="mode"
            placeholder="Vyberte typ"
            className="w-full"
            options={MODE_OPTIONS}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-service-price">Cena (Kč)</Label>
        <Input
          id="add-service-price"
          name="priceKc"
          type="number"
          min="1"
          step="1"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-service-description">Popis (nepovinné)</Label>
        <Textarea id="add-service-description" name="description" rows={2} />
      </div>
    </FormDialog>
  );
}
