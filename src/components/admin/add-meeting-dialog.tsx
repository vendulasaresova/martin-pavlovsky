"use client";

import { createMeetingEvent } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { FormSelect } from "@/components/admin/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/components/date-picker-field";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { todayDateString } from "@/lib/date";

export function AddMeetingDialog({
  clientId,
  assignments,
}: {
  clientId: string;
  assignments: { assignmentId: string; serviceName: string }[];
}) {
  return (
    <FormDialog
      trigger="+ Přidat setkání"
      title="Přidat setkání"
      contentClassName="sm:max-w-md"
      action={createMeetingEvent.bind(null, clientId)}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="meeting-service">Služba</Label>
        <FormSelect
          id="meeting-service"
          name="assignmentId"
          placeholder="Vyberte službu"
          options={assignments.map((a) => ({
            value: a.assignmentId,
            label: a.serviceName,
          }))}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="meeting-date">Datum</Label>
        <DatePickerField
          id="meeting-date"
          name="date"
          defaultValue={todayDateString()}
        />
      </div>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label>Od</Label>
          <TimePickerField name="startTime" />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label>Do</Label>
          <TimePickerField name="endTime" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="meeting-notes">Poznámka (jen pro tebe)</Label>
        <RichTextEditor
          id="meeting-notes"
          name="notes"
          placeholder="Zápis ze setkání…"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="meeting-client-message">Vzkaz pro klienta</Label>
        <RichTextEditor
          id="meeting-client-message"
          name="clientMessage"
          placeholder="Co si z toho odnést…"
        />
      </div>
    </FormDialog>
  );
}
