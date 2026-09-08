"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

import {
  deleteConsultationEvent,
  updateConsultationEvent,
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
import type { ClientConsultationEvent } from "@/lib/db/queries/consultations";
import { dateKeyLocal, formatCzechTime } from "@/lib/date";

const STATUS_LABEL: Record<string, string> = {
  booked: "naplánováno",
  completed: "hotovo",
  cancelled: "zrušeno",
};

function DeleteConsultationButton({
  clientId,
  consultationId,
  onDeleted,
}: {
  clientId: string;
  consultationId: string;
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
        if (!confirm("Opravdu smazat tuto konzultaci?")) return;
        startTransition(async () => {
          await deleteConsultationEvent(clientId, consultationId);
          onDeleted();
        });
      }}
    >
      <Trash2 />
      {pending ? "Mažu…" : "Smazat"}
    </Button>
  );
}

export function ConsultationDetailsDialog({
  clientId,
  consultation,
  onOpenChange,
}: {
  clientId: string;
  consultation: ClientConsultationEvent | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={consultation !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {consultation && (
          <>
            <DialogHeader>
              <DialogTitle>{consultation.serviceName ?? "Konzultace"}</DialogTitle>
              <p className="text-sm text-muted-foreground">
                {STATUS_LABEL[consultation.status] ?? consultation.status}
              </p>
            </DialogHeader>
            <form
              key={consultation.id}
              action={async (formData) => {
                await updateConsultationEvent(clientId, consultation.id, formData);
                onOpenChange(false);
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <Label>Datum</Label>
                <DatePickerField
                  name="date"
                  defaultValue={dateKeyLocal(consultation.startsAt)}
                />
              </div>
              <div className="flex gap-3">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label>Od</Label>
                  <TimePickerField
                    name="startTime"
                    defaultValue={formatCzechTime(consultation.startsAt)}
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label>Do</Label>
                  <TimePickerField
                    name="endTime"
                    defaultValue={formatCzechTime(consultation.endsAt)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Poznámka (jen pro tebe)</Label>
                <RichTextEditor
                  name="notes"
                  defaultValue={consultation.notes ?? ""}
                  placeholder="Zápis z konzultace…"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Vzkaz pro klienta</Label>
                <RichTextEditor
                  name="clientMessage"
                  defaultValue={consultation.clientMessage ?? ""}
                  placeholder="Co si z toho odnést…"
                />
              </div>
              <DialogFooter className="sm:justify-between">
                <DeleteConsultationButton
                  clientId={clientId}
                  consultationId={consultation.id}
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
