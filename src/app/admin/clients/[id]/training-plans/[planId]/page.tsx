import { notFound } from "next/navigation";

import {
  deleteTrainingPlan,
  updateTrainingPlanFocus,
  updateTrainingPlanTitle,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { AutoSubmitTextField } from "@/components/admin/auto-submit-text-field";
import { FormSelect } from "@/design-system/molecules/form-select";
import { TrainingSessionEditor } from "@/components/admin/training-log-editor";
import { publishTrainingPlan } from "@/app/admin/clients/actions";
import { PublishPlanButton } from "@/components/admin/publish-plan-button";
import { DeleteIconButton } from "@/design-system/molecules/delete-icon-button";
import { TrainingPlanDaysEditor } from "@/components/admin/training-plan-days-editor";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getExerciseLibrary } from "@/lib/db/queries/exercises";
import {
  getClientExerciseNotes,
  getLastLoggedExercisePerformance,
  getPreviousSetsByExercise,
  getTrainingEventForPlan,
  getTrainingPlanDetail,
} from "@/lib/db/queries/training";
import { BackLink } from "@/design-system/atoms/back-link";
import { PageContainer } from "@/design-system/layout/page-container";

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
  searchParams,
}: PageProps<"/admin/clients/[id]/training-plans/[planId]">) {
  await getCurrentProvider();
  const { id, planId } = await params;
  const { zapis } = await searchParams;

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

  // A booked training: one Hevy-style screen, logging from its start time
  // on (planning until then, even on the day itself); a plán keeps the
  // detailed plan editor.
  const event = isInstance ? await getTrainingEventForPlan(planId) : null;
  // "Začít zapisovat už teď" (?zapis=1): log before the planned start, e.g.
  // the client came early. View only, nothing changes in the calendar.
  const earlyLog = !!event && !event.started && zapis === "1";
  const logMode = !!event?.started || earlyLog;
  const [previousSets, exerciseNotes] = isInstance
    ? await Promise.all([
        getPreviousSetsByExercise(id, exerciseNames, event?.startsAt ?? new Date(), planId),
        getClientExerciseNotes(id),
      ])
    : [new Map(), { private: {}, client: {} }];

  return (
    <PageContainer>
      <BackLink href={`/admin/clients/${id}?tab=trenink${isInstance ? "" : "&view=plany"}`}>Zpět na klienta</BackLink>

      <div className="flex items-center gap-2">
        <form
          action={updateTrainingPlanTitle.bind(null, planId)}
          className="flex-1"
        >
          <AutoSubmitTextField
            aria-label="Název plánu"
            name="title"
            defaultValue={plan.title}
            className="text-h1"
          />
        </form>
        {!isInstance && (
          <PublishPlanButton
            publishedAt={plan.publishedAt}
            where="v záložce Trénink (Moje plány)"
            publish={publishTrainingPlan.bind(null, id, planId)}
          />
        )}
        <DeleteIconButton
          label="Smazat plán"
          confirmMessage="Smazat celý tento tréninkový plán, včetně cviků a sérií?"
          onDelete={deleteTrainingPlan.bind(null, planId)}
        />
      </div>

      <form action={updateTrainingPlanFocus.bind(null, planId)} className="max-w-xs">
        <FormSelect
          aria-label="Zaměření"
          name="focus"
          defaultValue={plan.focus ?? undefined}
          placeholder="Zaměření (pro týdenní rozvrh)"
          options={FOCUS_OPTIONS}
          autoSubmit
        />
      </form>

      {isInstance ? (
        <TrainingSessionEditor
          planId={planId}
          dayId={plan.days[0]?.id ?? null}
          exercises={plan.days.flatMap((day) => day.exercises)}
          exerciseLibrary={exerciseLibrary}
          previous={Object.fromEntries(previousSets)}
          notes={exerciseNotes}
          logMode={logMode}
          earlyLog={earlyLog}
          startsAt={event?.startsAt ?? null}
          baseHref={`/admin/clients/${id}/training-plans/${planId}`}
        />
      ) : (
        <TrainingPlanDaysEditor
          planId={planId}
          days={plan.days}
          exerciseLibrary={exerciseLibrary}
          isInstance={isInstance}
          lastPerformanceByExerciseName={lastPerformanceByExerciseName}
        />
      )}
    </PageContainer>
  );
}
