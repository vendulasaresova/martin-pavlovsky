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
import { SubmitButton } from "@/design-system/atoms/submit-button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";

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
    <Sheet open={open} onOpenChange={setOpen}>
      {compact ? (
        <SheetTrigger render={<IconButton variant="ghost" aria-label="Přidat měření" />}>
          <Plus />
        </SheetTrigger>
      ) : (
        <SheetTrigger render={<Button size="xl" variant="outline" />}>
          + Přidat měření
        </SheetTrigger>
      )}
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Přidat měření</SheetTitle>
        </SheetHeader>
        <SheetForm
          action={async (formData) => {
            await submitMeasurement(formData, {
              weight: addMyMeasurement,
              inbody: addMyInbodyMeasurement,
            });
            setOpen(false);
          }}
        >
          <SheetBody className="flex flex-col gap-4">
            <MeasurementFormFields idPrefix="client-measurement" defaultKind={defaultKind} />
          </SheetBody>
          <SheetFooter>
            <SubmitButton size="xl" loadingText="Přidávám…">
              Přidat
            </SubmitButton>
          </SheetFooter>
        </SheetForm>
      </SheetContent>
    </Sheet>
  );
}
