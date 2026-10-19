"use client";

import { addInbodyMeasurement } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { DatePickerField } from "@/components/date-picker-field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { todayDateString } from "@/lib/date";

function NumberField({
  id,
  name,
  label,
  unit,
  step = "0.1",
  placeholder,
}: {
  id: string;
  name: string;
  label: string;
  unit: string;
  step?: string;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <InputGroup>
        <InputGroupInput
          id={id}
          name={name}
          type="number"
          inputMode="decimal"
          step={step}
          min="0"
          required
          placeholder={placeholder}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText>{unit}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

export function AddInbodyMeasurementDialog({ clientId }: { clientId: string }) {
  return (
    <FormDialog
      trigger="+ Přidat InBody měření"
      title="Přidat InBody měření"
      action={addInbodyMeasurement.bind(null, clientId)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="inbody-date">Datum</Label>
        <DatePickerField id="inbody-date" name="measuredAt" defaultValue={todayDateString()} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField id="weightKg" name="weightKg" label="Hmotnost" unit="kg" placeholder="82.5" />
        <NumberField id="smmKg" name="smmKg" label="Svalová hmota (SMM)" unit="kg" placeholder="35.2" />
        <NumberField id="fatMassKg" name="fatMassKg" label="Tuková hmota" unit="kg" placeholder="18.4" />
        <NumberField id="bodyFatPercent" name="bodyFatPercent" label="Tuk" unit="%" placeholder="22.3" />
        <NumberField id="bmi" name="bmi" label="BMI" unit="" placeholder="24.1" />
        <NumberField
          id="visceralFatLevel"
          name="visceralFatLevel"
          label="Viscerální tuk"
          unit="úroveň"
          step="1"
          placeholder="7"
        />
        <NumberField
          id="totalBodyWaterL"
          name="totalBodyWaterL"
          label="Voda v těle"
          unit="l"
          placeholder="41.6"
        />
        <NumberField
          id="inbodyScore"
          name="inbodyScore"
          label="InBody skóre"
          unit="/ 100"
          step="1"
          placeholder="78"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="inbody-note">Poznámka</Label>
        <Input id="inbody-note" name="note" placeholder="Volitelné…" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="inbody-report">Protokol z InBody (nepovinné)</Label>
        <Input
          id="inbody-report"
          name="report"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
        />
        <p className="text-xs text-muted-foreground">PDF nebo fotka, maximálně 7 MB.</p>
      </div>
    </FormDialog>
  );
}
