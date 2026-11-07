"use client";

import { deleteEvent, updateEvent } from "@/app/admin/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { Button } from "@/design-system/atoms/button";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle } from "@/design-system/organisms/sheet";
import { RichTextEditor } from "@/design-system/organisms/rich-text-editor";
import { toast } from "@/design-system/organisms/toast";
import { dateKeyLocal, formatCzechTime } from "@/lib/date";
import { Field } from "@/design-system/molecules/field";

const STATUS_LABEL: Record<string, string> = {
  booked: "rezervace",
  completed: "hotovo",
  cancelled: "zrušeno",
  blocked: "blokace",
};

function formatPrice(priceCents: number | null) {
  if (priceCents === null) return null;
  return `${(priceCents / 100).toLocaleString("cs-CZ")} Kč`;
}

export type CalendarEvent = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  notes: string | null;
  clientMessage: string | null;
  clientName: string | null;
  serviceName: string | null;
  serviceCategory: string | null;
  priceCents: number | null;
};

function DeleteEventButton({ eventId }: { eventId: string }) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="destructive" size="sm" />}
      title="Opravdu smazat tuto událost?"
      confirmLabel="Smazat"
      onConfirm={async () => {
        await deleteEvent(eventId, new FormData());
        toast.success("Událost smazána.");
      }}
    >
      Smazat
    </ConfirmDialog>
  );
}

export function EventDetailsDialog({
  event,
  onOpenChange,
}: {
  event: CalendarEvent | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={event !== null} onOpenChange={onOpenChange}>
      <SheetContent>
        {event && (
          <>
            <SheetHeader>
              <SheetTitle>
                {event.clientName ?? "Blokace"}
                {event.serviceName ? ` · ${event.serviceName}` : ""}
              </SheetTitle>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABEL[event.status] ?? event.status}
                {event.priceCents !== null && ` · ${formatPrice(event.priceCents)}`}
              </p>
            </SheetHeader>
            <SheetForm key={event.id} action={updateEvent.bind(null, event.id)}>
              <SheetBody className="flex flex-col gap-4">
              <Field label="Datum">
                <DatePickerField
                  name="date"
                  defaultValue={dateKeyLocal(event.startsAt)}
                />
              </Field>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Field label="Od" className="flex-1">
                  <TimePickerField
                    name="startTime"
                    defaultValue={formatCzechTime(event.startsAt)}
                  />
                </Field>
                <Field label="Do" className="flex-1">
                  <TimePickerField
                    name="endTime"
                    defaultValue={formatCzechTime(event.endsAt)}
                  />
                </Field>
              </div>

              <Field label="Poznámka (jen pro tebe)">
                <RichTextEditor
                  name="notes"
                  defaultValue={event.notes ?? ""}
                  placeholder="Rychlý zápis…"
                />
              </Field>

              {event.clientName && (
                <Field label="Vzkaz pro klienta">
                  <RichTextEditor
                    name="clientMessage"
                    defaultValue={event.clientMessage ?? ""}
                    placeholder="Co si z toho odnést…"
                  />
                </Field>
              )}

              </SheetBody>
              <SheetFooter className="sm:justify-between">
                <DeleteEventButton eventId={event.id} />
                <SubmitButton size="sm" variant="outline" />
              </SheetFooter>
            </SheetForm>
          </>
        )}
          </SheetContent>
    </Sheet>
  );
}
