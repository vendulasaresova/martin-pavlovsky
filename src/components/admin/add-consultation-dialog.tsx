"use client";

import { useState } from "react";

import { createConsultationNote } from "@/app/admin/clients/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { todayDateString } from "@/lib/date";

export function AddConsultationDialog({ clientId }: { clientId: string }) {
  const [open, setOpen] = useState(false);
  const action = createConsultationNote.bind(null, clientId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Přidat konzultaci
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Přidat konzultaci</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label>Datum</Label>
            <DatePickerField name="occurredAt" defaultValue={todayDateString()} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Poznámka</Label>
            <RichTextEditor name="notes" placeholder="Zápis z konzultace…" />
          </div>
          <DialogFooter>
            <Button type="submit">Přidat</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
