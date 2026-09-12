"use client";

import { addMeasurement } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { DatePickerField } from "@/components/date-picker-field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { todayDateString } from "@/lib/date";

export function AddMeasurementDialog({ clientId }: { clientId: string }) {
  return (
    <FormDialog
      trigger="+ Přidat měření"
      title="Přidat měření"
      action={addMeasurement.bind(null, clientId)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="measurement-date">Datum</Label>
        <DatePickerField id="measurement-date" name="measuredAt" defaultValue={todayDateString()} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="measurement-weight">Hmotnost</Label>
        <InputGroup>
          <InputGroupInput
            id="measurement-weight"
            name="weightKg"
            type="number"
            inputMode="decimal"
            step="0.1"
            min="0"
            required
            placeholder="82.5"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>kg</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="measurement-note">Poznámka</Label>
        <Input id="measurement-note" name="note" placeholder="Volitelné — ráno nalačno…" />
      </div>
    </FormDialog>
  );
}
