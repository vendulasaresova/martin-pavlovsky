"use client";

import { useState } from "react";

import { createServicePackage } from "@/app/admin/services/actions";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { FormSelect } from "@/design-system/molecules/form-select";
import { PackagePriceFields } from "@/components/admin/package-price-fields";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";

export function AddPackageDialog({
  services,
}: {
  services: { id: string; name: string; priceCents: number }[];
}) {
  const [serviceId, setServiceId] = useState<string | null>(null);
  const selected = services.find((s) => s.id === serviceId) ?? null;

  return (
    <FormDialog trigger="+ Přidat balíček" title="Přidat balíček" action={createServicePackage}>
      <Field label="Služba" htmlFor="add-package-service">
        <FormSelect
          id="add-package-service"
          name="serviceTypeId"
          placeholder="Vyber službu"
          className="w-full"
          options={services.map((s) => ({ value: s.id, label: s.name }))}
          onValueChange={setServiceId}
        />
      </Field>
      {/* Re-keyed on the service — a stale Sleva/Cena computed against the
          previous service's price shouldn't survive switching to another
          one (units stays, since that part of the choice is independent). */}
      <PackagePriceFields
        key={serviceId ?? "none"}
        idPrefix="add-package"
        basePriceCents={selected?.priceCents ?? null}
      />
      <Field label="Platnost (měsíců)" htmlFor="add-package-valid">
        <Input
          id="add-package-valid"
          name="validMonths"
          type="number"
          min="1"
          step="1"
          required
        />
      </Field>
    </FormDialog>
  );
}
