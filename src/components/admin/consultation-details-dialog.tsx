"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

import {
  deleteConsultationNote,
  updateConsultationNote,
} from "@/app/admin/clients/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import type { ClientConsultation } from "@/lib/db/queries/consultations";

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
          await deleteConsultationNote(clientId, consultationId);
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
  consultation: ClientConsultation | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={consultation !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {consultation && (
          <>
            <DialogHeader>
              <DialogTitle>Konzultace</DialogTitle>
            </DialogHeader>
            <form
              key={consultation.id}
              action={async (formData) => {
                await updateConsultationNote(clientId, consultation.id, formData);
                onOpenChange(false);
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <Label>Datum</Label>
                <DatePickerField name="occurredAt" defaultValue={consultation.occurredAt} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Poznámka</Label>
                <RichTextEditor
                  name="notes"
                  defaultValue={consultation.notes ?? ""}
                  placeholder="Zápis z konzultace…"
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
