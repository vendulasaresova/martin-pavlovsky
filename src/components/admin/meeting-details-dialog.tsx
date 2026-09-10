"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

import {
  deleteMeetingEvent,
  updateMeetingEvent,
} from "@/app/admin/clients/actions";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/components/date-picker-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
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
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm("Opravdu smazat toto setkání?")) return;
        startTransition(async () => {
          await deleteMeetingEvent(clientId, meetingId);
          onDeleted();
        });
      }}
    >
      <Trash2 />
      {pending ? "Mažu…" : "Smazat"}
    </Button>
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
      <DialogContent className="sm:max-w-md">
        {meeting && (
          <>
            <DialogHeader>
              <DialogTitle>{meeting.serviceName ?? "Setkání"}</DialogTitle>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABEL[meeting.status] ?? meeting.status}
              </p>
            </DialogHeader>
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
              <div className="flex gap-3">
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
                  placeholder="Zápis ze setkání…"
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
                <Button type="submit">Uložit</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
