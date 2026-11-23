"use client";

import { createServiceType } from "@/app/admin/services/actions";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { FormSelect } from "@/design-system/molecules/form-select";
import { Input } from "@/design-system/atoms/input";
import { Textarea } from "@/design-system/atoms/textarea";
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

export function AddServiceDialog() {
  return (
    <FormDialog
      trigger="+ Přidat službu"
      triggerVariant="default"
      title="Přidat službu"
      action={createServiceType}
    >
      <Field label="Název" htmlFor="add-service-name">
        <Input id="add-service-name" name="name" required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Kategorie" htmlFor="add-service-category">
          <FormSelect
            id="add-service-category"
            name="category"
            placeholder="Vyber kategorii"
            className="w-full"
            options={CATEGORY_OPTIONS}
          />
        </Field>
        <Field label="Typ" htmlFor="add-service-mode">
          <FormSelect
            id="add-service-mode"
            name="mode"
            placeholder="Vyber typ"
            className="w-full"
            options={MODE_OPTIONS}
          />
        </Field>
      </div>
      <Field label="Cena (Kč)" htmlFor="add-service-price">
        <Input
          id="add-service-price"
          name="priceKc"
          type="number"
          min="1"
          step="1"
          required
        />
      </Field>
      <Field label="Popis (nepovinné)" htmlFor="add-service-description">
        <Textarea id="add-service-description" name="description" rows={2} />
      </Field>
    </FormDialog>
  );
}
