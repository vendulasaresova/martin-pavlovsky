"use client";

import { useFormStatus } from "react-dom";

import { createTrainingPlan } from "@/app/admin/clients/actions";

// Deliberately not the shared pill-shaped Button — a dashed "add" tile reads
// as "create a new one" at a glance, instead of looking like just another
// training variant next to Trénink 1, Trénink 2, ...
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-input px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
    >
      {pending ? "Přidávám…" : "+ Přidat trénink"}
    </button>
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
