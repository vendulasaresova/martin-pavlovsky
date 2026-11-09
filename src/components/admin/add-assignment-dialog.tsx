"use client";

import { createAssignment } from "@/app/admin/clients/actions";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { FormSelect } from "@/design-system/molecules/form-select";
import { Input } from "@/design-system/atoms/input";
import { Field } from "@/design-system/molecules/field";
import { formatPrice } from "@/lib/price";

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
      <Field label="Služba" htmlFor="assignment-service">
        <FormSelect
          id="assignment-service"
          name="serviceTypeId"
          placeholder="Vyber službu"
          className="w-full"
          options={services.map((service) => ({
            value: service.id,
            label: `${service.name} · ${formatPrice(service.priceCents)}`,
          }))}
        />
      </Field>
      <Field label="Počet v balíčku (nepovinné)" htmlFor="assignment-units">
        <Input
          id="assignment-units"
          name="units"
          type="number"
          min={1}
          step={1}
          placeholder="bez omezení"
        />
      </Field>
      <Field label="Cena celkem v Kč (nepovinné)" htmlFor="assignment-price">
        <Input
          id="assignment-price"
          name="price"
          type="number"
          min={0}
          step={1}
          placeholder="automaticky"
        />
      </Field>
      <Field label="Platnost do (nepovinné)" htmlFor="assignment-valid-until">
        <DatePickerField id="assignment-valid-until" name="validUntil" />
      </Field>
      <p className="text-sm text-muted-foreground">
        U balíčků z ceníku (5 nebo 10 tréninků, 3, 5 nebo 10 kontrolních
        konzultací) se cena se slevou a platnost doplní samy.
      </p>
    </FormDialog>
  );
}
