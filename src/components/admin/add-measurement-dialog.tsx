"use client";

import { Plus } from "lucide-react";

import { addInbodyMeasurement, addMeasurement } from "@/app/admin/clients/actions";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import {
  MeasurementFormFields,
  submitMeasurement,
  type MeasurementKind,
} from "@/components/measurement-form-fields";

// Single entry point for both a home weigh-in and an InBody scan — the
// kind is picked inside the form (see MeasurementFormFields). `compact`
// is the icon-only "+" in the Historie vážení / Historie InBody headers,
// so adding one doesn't mean scrolling back up to the main button.
export function AddMeasurementDialog({
  clientId,
  defaultKind,
  compact = false,
}: {
  clientId: string;
  defaultKind?: MeasurementKind;
  compact?: boolean;
}) {
  return (
    <FormDialog
      trigger={compact ? <Plus /> : "+ Přidat měření"}
      triggerSize={compact ? "icon-sm" : "sm"}
      triggerVariant={compact ? "ghost" : "outline"}
      triggerAriaLabel={compact ? "Přidat měření" : undefined}
      title="Přidat měření"
      contentClassName="sm:max-w-md"
      action={(formData) =>
        submitMeasurement(formData, {
          weight: addMeasurement.bind(null, clientId),
          inbody: addInbodyMeasurement.bind(null, clientId),
        })
      }
    >
      <MeasurementFormFields idPrefix="admin-measurement" defaultKind={defaultKind} />
    </FormDialog>
  );
}
