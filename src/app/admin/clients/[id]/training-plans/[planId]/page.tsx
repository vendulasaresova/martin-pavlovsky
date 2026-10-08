import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import {
  deleteTrainingPlan,
  updateTrainingPlanFocus,
  updateTrainingPlanTitle,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { AutoSubmitTextField } from "@/components/admin/auto-submit-text-field";
import { FormSelect } from "@/components/admin/form-select";
import {
  DeleteIconButton,
  TrainingPlanDaysEditor,
} from "@/components/admin/training-plan-days-editor";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getExerciseLibrary } from "@/lib/db/queries/exercises";
import {
  getLastLoggedExercisePerformance,
  getTrainingPlanDetail,
} from "@/lib/db/queries/training";

// The trainer's own classic-split vocabulary — covers whole-body, upper/
// lower, push/pull/legs, and a full bro-split, so almost any variant a
// trainer actually programs has a matching option.
const FOCUS_OPTIONS = [
  { value: "Celé tělo", label: "Celé tělo" },
  { value: "Horní polovina těla", label: "Horní polovina těla" },
  { value: "Dolní polovina těla", label: "Dolní polovina těla" },
  { value: "Tlaky", label: "Tlaky" },
  { value: "Tahy", label: "Tahy" },
  { value: "Nohy", label: "Nohy" },
  { value: "Ruce", label: "Ruce" },
  { value: "Hrudník", label: "Hrudník" },
  { value: "Záda", label: "Záda" },
  { value: "Ramena", label: "Ramena" },
  { value: "Core / střed těla", label: "Core / střed těla" },
];

export default async function TrainingPlanEditorPage({
  params,
}: PageProps<"/admin/clients/[id]/training-plans/[planId]">) {
  await getCurrentProvider();
  const { id, planId } = await params;

  const [plan, exerciseLibrary] = await Promise.all([
    getTrainingPlanDetail(planId),
    getExerciseLibrary(),
  ]);
  if (!plan) notFound();

  // Mini-log ("naposledy") only makes sense on an instance (a rutina
  // template was never actually performed) — see schema.ts's
  // trainingPlans.sourcePlanId.
  const isInstance = plan.sourcePlanId !== null;
  const exerciseNames = plan.days.flatMap((day) => day.exercises.map((e) => e.name));
  const lastPerformanceByExerciseName = isInstance
    ? await getLastLoggedExercisePerformance(id, exerciseNames)
    : new Map();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <Link
        href={`/admin/clients/${id}?tab=trenink`}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Zpět na klienta
      </Link>

      <div className="flex items-center gap-2">
        <form
          action={updateTrainingPlanTitle.bind(null, planId)}
          className="flex-1"
        >
          <AutoSubmitTextField
            name="title"
            defaultValue={plan.title}
            className="text-2xl font-medium tracking-tight"
          />
        </form>
        <DeleteIconButton
          label="Smazat plán"
          confirmMessage="Smazat celý tento tréninkový plán, včetně cviků a sérií?"
          onDelete={deleteTrainingPlan.bind(null, planId)}
        />
      </div>

      <form action={updateTrainingPlanFocus.bind(null, planId)} className="max-w-xs">
        <FormSelect
          name="focus"
          defaultValue={plan.focus ?? undefined}
          placeholder="Zaměření — pro týdenní rozvrh"
          options={FOCUS_OPTIONS}
          autoSubmit
        />
      </form>

      <TrainingPlanDaysEditor
        planId={planId}
        days={plan.days}
        exerciseLibrary={exerciseLibrary}
        isInstance={isInstance}
        lastPerformanceByExerciseName={lastPerformanceByExerciseName}
      />
    </div>
  );
}
