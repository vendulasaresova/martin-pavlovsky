"use client";

import { useState } from "react";

import { addInbodyMeasurement } from "@/app/admin/clients/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  const [open, setOpen] = useState(false);
  const action = addInbodyMeasurement.bind(null, clientId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Přidat InBody měření
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Přidat InBody měření</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label>Datum</Label>
            <DatePickerField name="measuredAt" defaultValue={todayDateString()} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField id="weightKg" name="weightKg" label="Váha" unit="kg" placeholder="82.5" />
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
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
