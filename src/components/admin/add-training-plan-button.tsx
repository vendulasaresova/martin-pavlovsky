"use client";

import { createTrainingPlan } from "@/app/admin/clients/actions";
import { FormDialog } from "@/components/admin/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AddTrainingPlanDialog({
  assignmentId,
}: {
  assignmentId: string;
}) {
  return (
    <FormDialog
      trigger="+ Nový tréninkový plán"
      title="Nový tréninkový plán"
      submitLabel="Vytvořit a upravit"
      action={createTrainingPlan.bind(null, assignmentId)}
      // createTrainingPlan redirects straight to the plan editor on
      // success, which unmounts this dialog — no manual close needed.
      autoClose={false}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Název</Label>
        <Input
          id="title"
          name="title"
          placeholder="např. Plán pro posilovnu"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Popis</Label>
        <Textarea
          id="notes"
          name="notes"
          placeholder="Krátký popis, který uvidí klient na kartě plánu…"
        />
      </div>
    </FormDialog>
  );
}
