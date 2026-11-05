"use client";

import { useFormStatus } from "react-dom";

import { createTrainingPlan } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

// Same "+ Přidat X" pill button every other admin add-action uses (see
// FormDialog's own trigger) — this one just submits straight away instead
// of opening a dialog first, so it's a bare form/Button, not FormDialog.
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="outline" disabled={pending}>
      {pending ? "Přidávám…" : "+ Přidat tréninkový plán"}
    </Button>
  );
}

// One click, no naming dialog first — creates the plan with a numbered
// default title ("Trénink N") and lands straight on its exercises/sets
// table (see createTrainingPlan), same as every other training variant.
// The title (and "zaměření" — focus, e.g. "Celé tělo") is editable from the
// editor page once it exists.
export function AddTrainingPlanButton({
  assignmentId,
  nextIndex,
  paid = true,
}: {
  assignmentId: string;
  nextIndex: number;
  // False asks "tahle služba ještě není zaplacená, pokračovat?" first —
  // same "Martin's call" confirm as AddNutritionPlanDialog's own
  // confirmUnpaid, just via ConfirmDialog instead of FormDialog since this
  // one has no form of its own to gate, only the single submit.
  paid?: boolean;
}) {
  const title = `Trénink ${nextIndex}`;

  if (!paid) {
    return (
      <ConfirmDialog
        trigger={<Button size="sm" variant="outline" />}
        title="Tahle služba ještě není zaplacená"
        description="Klient za tuhle službu ještě nezaplatil. Chceš tréninkový plán i přesto rovnou vytvořit?"
        confirmLabel="Ano, pokračovat"
        destructive={false}
        onConfirm={() => {
          const formData = new FormData();
          formData.set("title", title);
          return createTrainingPlan(assignmentId, formData);
        }}
      >
        + Přidat tréninkový plán
      </ConfirmDialog>
    );
  }

  return (
    <form action={createTrainingPlan.bind(null, assignmentId)}>
      <input type="hidden" name="title" value={title} />
      <SubmitButton />
    </form>
  );
}
