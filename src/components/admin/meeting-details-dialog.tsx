"use client";

import {
  deleteMeetingEvent,
  updateMeetingEvent,
} from "@/app/admin/clients/actions";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/components/date-picker-field";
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
import type { ClientMeetingEvent } from "@/lib/db/queries/meetings";
import { dateKeyLocal, formatCzechTime } from "@/lib/date";

const STATUS_LABEL: Record<string, string> = {
  booked: "naplánováno",
  completed: "hotovo",
  cancelled: "zrušeno",
};

function DeleteMeetingButton({
  clientId,
  meetingId,
  onDeleted,
}: {
  clientId: string;
  meetingId: string;
  onDeleted: () => void;
}) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="destructive" size="sm" />}
      title="Opravdu smazat tento termín?"
      confirmLabel="Smazat"
      onConfirm={async () => {
        await deleteMeetingEvent(clientId, meetingId);
        onDeleted();
        toast.success("Termín smazán.");
      }}
    >
      Smazat
    </ConfirmDialog>
  );
}

export function MeetingDetailsDialog({
  clientId,
  meeting,
  onOpenChange,
}: {
  clientId: string;
  meeting: ClientMeetingEvent | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={meeting !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {meeting && (
          <>
            <DialogHeader>
              <DialogTitle>{meeting.serviceName ?? "Termín"}</DialogTitle>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABEL[meeting.status] ?? meeting.status}
              </p>
            </DialogHeader>
            {/* Preparing a training's content and logging its sets lives in
                the Trénink tab; Termíny stays the plain calendar overview. */}
            {meeting.serviceCategory === "trenink" && meeting.status !== "cancelled" && (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                nativeButton={false}
                render={<a href={`/admin/clients/${clientId}?tab=trenink`} />}
              >
                {meeting.trainingPlanId ? "Obsah tréninku →" : "Připravit trénink →"}
              </Button>
            )}
            <form
              key={meeting.id}
              action={async (formData) => {
                await updateMeetingEvent(clientId, meeting.id, formData);
                onOpenChange(false);
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <Label>Datum</Label>
                <DatePickerField
                  name="date"
                  defaultValue={dateKeyLocal(meeting.startsAt)}
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label>Od</Label>
                  <TimePickerField
                    name="startTime"
                    defaultValue={formatCzechTime(meeting.startsAt)}
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label>Do</Label>
                  <TimePickerField
                    name="endTime"
                    defaultValue={formatCzechTime(meeting.endsAt)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Poznámka (jen pro tebe)</Label>
                <RichTextEditor
                  name="notes"
                  defaultValue={meeting.notes ?? ""}
                  placeholder="Poznámka k termínu…"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Vzkaz pro klienta</Label>
                <RichTextEditor
                  name="clientMessage"
                  defaultValue={meeting.clientMessage ?? ""}
                  placeholder="Co si z toho odnést…"
                />
              </div>
              <DialogFooter className="sm:justify-between">
                <DeleteMeetingButton
                  clientId={clientId}
                  meetingId={meeting.id}
                  onDeleted={() => onOpenChange(false)}
                />
                <Button type="submit" size="sm">Uložit</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
