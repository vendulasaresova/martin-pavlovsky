"use client";

import { deleteEvent, updateEvent } from "@/app/admin/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { SaveButton } from "@/components/admin/save-button";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { toast } from "@/components/ui/toast";
import { dateKeyLocal, formatCzechTime } from "@/lib/date";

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
    <Dialog open={event !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {event && (
          <>
            <DialogHeader>
              <DialogTitle>
                {event.clientName ?? "Blokace"}
                {event.serviceName ? ` · ${event.serviceName}` : ""}
              </DialogTitle>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABEL[event.status] ?? event.status}
                {event.priceCents !== null && ` · ${formatPrice(event.priceCents)}`}
              </p>
            </DialogHeader>
            <form
              key={event.id}
              action={updateEvent.bind(null, event.id)}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <Label>Datum</Label>
                <DatePickerField
                  name="date"
                  defaultValue={dateKeyLocal(event.startsAt)}
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label>Od</Label>
                  <TimePickerField
                    name="startTime"
                    defaultValue={formatCzechTime(event.startsAt)}
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label>Do</Label>
                  <TimePickerField
                    name="endTime"
                    defaultValue={formatCzechTime(event.endsAt)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Poznámka (jen pro tebe)</Label>
                <RichTextEditor
                  name="notes"
                  defaultValue={event.notes ?? ""}
                  placeholder="Rychlý zápis…"
                />
              </div>

              {event.clientName && (
                <div className="flex flex-col gap-1.5">
                  <Label>Vzkaz pro klienta</Label>
                  <RichTextEditor
                    name="clientMessage"
                    defaultValue={event.clientMessage ?? ""}
                    placeholder="Co si z toho odnést…"
                  />
                </div>
              )}

              <DialogFooter className="sm:justify-between">
                <DeleteEventButton eventId={event.id} />
                <SaveButton />
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
