"use client";

import { createEvent } from "@/app/admin/actions";
import { ClientServiceFields } from "@/components/admin/client-service-fields";
import { DatePickerField } from "@/components/date-picker-field";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";

export function AddEventDialog({
  open,
  onOpenChange,
  windowStart,
  initialDate,
  initialStartTime,
  initialEndTime,
  assignments,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  windowStart: string;
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  assignments: {
    assignmentId: string;
    clientId: string;
    clientName: string;
    serviceTypeId: string;
    serviceName: string;
  }[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nová událost</DialogTitle>
        </DialogHeader>
        {/* createEvent always ends in a redirect back to /admin/calendar?start=…,
            which remounts the page and this dialog with it — no manual close needed. */}
        <form
          key={`${initialDate}-${initialStartTime}`}
          action={createEvent}
          className="flex flex-col gap-4"
        >
          <input type="hidden" name="start" value={windowStart} />
          <div className="flex flex-col gap-1.5">
            <Label>Datum</Label>
            <DatePickerField name="date" defaultValue={initialDate} />
          </div>
          <ClientServiceFields assignments={assignments} />
          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1.5">
              <Label>Od</Label>
              <TimePickerField name="startTime" defaultValue={initialStartTime} />
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <Label>Do</Label>
              <TimePickerField name="endTime" defaultValue={initialEndTime} />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
