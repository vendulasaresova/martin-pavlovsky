"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { addMyInbodyMeasurement, addMyMeasurement } from "@/app/client/actions";
import {
  MeasurementFormFields,
  submitMeasurement,
  type MeasurementKind,
} from "@/components/measurement-form-fields";
import { Button } from "@/design-system/atoms/button";
import { IconButton } from "@/design-system/atoms/icon-button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/design-system/organisms/dialog";

// Single entry point for both a home weigh-in and an InBody scan — the
// kind is picked inside the form (see MeasurementFormFields). `compact`
// is the icon-only "+" in the Historie vážení / Historie InBody headings,
// so adding one doesn't mean scrolling back up to the main button.
export function AddMeasurementDialog({
  defaultKind,
  compact = false,
}: {
  defaultKind?: MeasurementKind;
  compact?: boolean;
} = {}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {compact ? (
        <DialogTrigger render={<IconButton variant="ghost" aria-label="Přidat měření" />}>
          <Plus />
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button size="xl" variant="outline" />}>
          + Přidat měření
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Přidat měření</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await submitMeasurement(formData, {
              weight: addMyMeasurement,
              inbody: addMyInbodyMeasurement,
            });
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <MeasurementFormFields idPrefix="client-measurement" defaultKind={defaultKind} />
          <DialogFooter>
            <Button type="submit" size="xl">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
