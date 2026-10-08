"use client";

import { createAssignment } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { FormSelect } from "@/components/admin/form-select";
import { Input } from "@/components/ui/input";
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
  return (
    <FormDialog
      trigger="+ Přidat službu"
      title="Přidat službu"
      action={createAssignment.bind(null, clientId)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="assignment-service">Služba</Label>
        <FormSelect
          id="assignment-service"
          name="serviceTypeId"
          placeholder="Vyberte službu"
          className="w-full"
          options={services.map((service) => ({
            value: service.id,
            label: `${service.name} — ${formatPrice(service.priceCents)}`,
          }))}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="assignment-units">Počet v balíčku (nepovinné)</Label>
        <Input
          id="assignment-units"
          name="units"
          type="number"
          min={1}
          step={1}
          placeholder="bez omezení"
        />
      </div>
    </FormDialog>
  );
}
