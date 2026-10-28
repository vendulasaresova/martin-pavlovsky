"use client";

import { useState } from "react";

import { createServicePackage } from "@/app/admin/services/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { FormSelect } from "@/components/admin/form-select";
import { PackagePriceFields } from "@/components/admin/package-price-fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AddPackageDialog({
  services,
}: {
  services: { id: string; name: string; priceCents: number }[];
}) {
  const [serviceId, setServiceId] = useState<string | null>(null);
  const selected = services.find((s) => s.id === serviceId) ?? null;

  return (
    <FormDialog trigger="+ Přidat balíček" title="Přidat balíček" action={createServicePackage}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-package-service">Služba</Label>
        <FormSelect
          id="add-package-service"
          name="serviceTypeId"
          placeholder="Vyberte službu"
          className="w-full"
          options={services.map((s) => ({ value: s.id, label: s.name }))}
          onValueChange={setServiceId}
        />
      </div>
      {/* Re-keyed on the service — a stale Sleva/Cena computed against the
          previous service's price shouldn't survive switching to another
          one (units stays, since that part of the choice is independent). */}
      <PackagePriceFields
        key={serviceId ?? "none"}
        idPrefix="add-package"
        basePriceCents={selected?.priceCents ?? null}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-package-valid">Platnost (měsíců)</Label>
        <Input
          id="add-package-valid"
          name="validMonths"
          type="number"
          min="1"
          step="1"
          required
        />
      </div>
    </FormDialog>
  );
}
