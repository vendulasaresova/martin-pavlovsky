"use client";

import { useFormStatus } from "react-dom";

import { createTrainingPlan } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";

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
}: {
  assignmentId: string;
  nextIndex: number;
}) {
  return (
    <form action={createTrainingPlan.bind(null, assignmentId)}>
      <input type="hidden" name="title" value={`Trénink ${nextIndex}`} />
      <SubmitButton />
    </form>
  );
}
