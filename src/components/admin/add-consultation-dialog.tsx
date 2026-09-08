"use client";

import { createConsultationNote } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { DatePickerField } from "@/components/date-picker-field";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { todayDateString } from "@/lib/date";

export function AddConsultationDialog({ clientId }: { clientId: string }) {
  return (
    <FormDialog
      trigger="+ Přidat konzultaci"
      title="Přidat konzultaci"
      contentClassName="sm:max-w-md"
      action={createConsultationNote.bind(null, clientId)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="consultation-date">Datum</Label>
        <DatePickerField id="consultation-date" name="occurredAt" defaultValue={todayDateString()} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="consultation-notes">Poznámka</Label>
        <RichTextEditor id="consultation-notes" name="notes" placeholder="Zápis z konzultace…" />
      </div>
    </FormDialog>
  );
}
