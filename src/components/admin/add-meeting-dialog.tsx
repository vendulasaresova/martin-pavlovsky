"use client";

import { createMeetingEvent } from "@/app/admin/clients/actions";
import { FormDialog } from "@/design-system/organisms/form-dialog";
import { FormSelect } from "@/design-system/molecules/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { RichTextEditor } from "@/design-system/organisms/rich-text-editor";
import { todayDateString } from "@/lib/date";
import { Field } from "@/design-system/molecules/field";

export function AddMeetingDialog({
  clientId,
  assignments,
}: {
  clientId: string;
  assignments: { assignmentId: string; serviceName: string }[];
}) {
  return (
    <FormDialog
      trigger="+ Přidat termín"
      title="Přidat termín"
      action={createMeetingEvent.bind(null, clientId)}
    >
      <Field label="Služba" htmlFor="meeting-service">
        <FormSelect
          id="meeting-service"
          name="assignmentId"
          placeholder="Vyber službu"
          options={assignments.map((a) => ({
            value: a.assignmentId,
            label: a.serviceName,
          }))}
        />
      </Field>
      <Field label="Datum" htmlFor="meeting-date">
        <DatePickerField
          id="meeting-date"
          name="date"
          defaultValue={todayDateString()}
        />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Field label="Od" className="flex-1">
          <TimePickerField name="startTime" />
        </Field>
        <Field label="Do" className="flex-1">
          <TimePickerField name="endTime" />
        </Field>
      </div>
      <Field label="Poznámka (jen pro tebe)" htmlFor="meeting-notes">
        <RichTextEditor
          id="meeting-notes"
          name="notes"
          placeholder="Poznámka k termínu…"
        />
      </Field>
      <Field label="Vzkaz pro klienta" htmlFor="meeting-client-message">
        <RichTextEditor
          id="meeting-client-message"
          name="clientMessage"
          placeholder="Co si z toho odnést…"
        />
      </Field>
    </FormDialog>
  );
}
