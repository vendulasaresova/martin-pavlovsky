"use client";

import { useState } from "react";

import { addMeasurement } from "@/app/admin/clients/actions";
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
  const [open, setOpen] = useState(false);
  const action = addMeasurement.bind(null, clientId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Přidat měření
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Přidat měření</DialogTitle>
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
          <div className="flex flex-col gap-1.5">
            <Label>Váha</Label>
            <InputGroup>
              <InputGroupInput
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
            <Label>Poznámka</Label>
            <Input name="note" placeholder="Volitelné — ráno nalačno…" />
          </div>
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
