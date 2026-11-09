import { notFound } from "next/navigation";
import { Dumbbell } from "lucide-react";

import { Badge } from "@/design-system/atoms/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getMyTrainingAccess,
  getTrainingPlanDetail,
  type TrainingPlanExercise,
} from "@/lib/db/queries/training";
import {
  formatRepsInterval,
  formatRestInterval,
  formatRpeInterval,
  setsWithWorkingNumber,
} from "@/lib/training-sets";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { PageHeader } from "@/design-system/layout/page-header";
import { DataTable } from "@/design-system/organisms/data-table";
import { PageContainer } from "@/design-system/layout/page-container";

function ExerciseCountLabel(count: number) {
  if (count === 1) return "1 cvik";
  if (count >= 2 && count <= 4) return `${count} cviky`;
  return `${count} cviků`;
}

function ExerciseList({ exercises }: { exercises: TrainingPlanExercise[] }) {
  return (
    <div className="flex flex-col gap-5">
      {exercises.map((exercise) => (
        <div key={exercise.id} className="flex flex-col gap-2">
          <div>
            <p className="font-medium text-foreground">{exercise.name}</p>
            {exercise.notes && (
              <p className="text-xs text-muted-foreground">{exercise.notes}</p>
            )}
          </div>
          {exercise.sets.length > 0 && (
            <DataTable
              columns={["Série", "Opakování", "Odpočinek", "RPE"]}
              rows={setsWithWorkingNumber(exercise.sets).map(({ set, workingNumber }) => ({
                key: set.id,
                cells: [
                  set.isWarmup ? "W" : String(workingNumber),
                  formatRepsInterval(exercise.repsMode, set.repsFrom, set.repsTo),
                  formatRestInterval(set.restFromSeconds, set.restToSeconds),
                  formatRpeInterval(set.rpeFrom, set.rpeTo),
                ],
              }))}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default async function ClientTrainingPlanPage({
  params,
}: PageProps<"/client/trenink/[assignmentId]/[planId]">) {
  await getCurrentClient();
  const { assignmentId, planId } = await params;

  // Full plans are only for clients who bought the tréninkový plán; for
  // osobní tréninky the rutiny stay with the trainer (see /client/trenink).
  const access = await getMyTrainingAccess();
  if (
    access.planAssignmentIds.length === 0 ||
    !access.allTrainingAssignmentIds.includes(assignmentId)
  ) {
    notFound();
  }

  const plan = await getTrainingPlanDetail(planId);
  if (!plan || plan.assignmentId !== assignmentId || plan.sourcePlanId) notFound();

  return (
    <PageContainer>
      <PageHeader
        back={{ href: "/client/trenink?tab=plany", label: "Moje plány" }}
        title={plan.title}
        meta={plan.focus && <Badge variant="outline">{plan.focus}</Badge>}
        description={plan.notes && <span className="whitespace-pre-wrap">{plan.notes}</span>}
      />

      {plan.days.every((day) => day.exercises.length === 0) ? (
        <Card>
          <CardContent>
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <IconChip size="xl">
                <Dumbbell className="size-5" strokeWidth={1.5} />
              </IconChip>
              <p className="text-sm text-muted-foreground">
                Obsah plánu se připravuje — brzy tu najdeš rozpis tréninků.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        // A plan has exactly one day under the hood (see
        // TrainingPlanDaysEditor) — its exercises are shown directly under
        // the plan's own title/focus badge above, no redundant per-day
        // heading. The multi-day layout only exists for plans from before
        // this changed; still handled below so nothing breaks for them.
        <div className="flex flex-col gap-4">
          {plan.days.length === 1 ? (
            <ExerciseList exercises={plan.days[0].exercises} />
          ) : (
            plan.days.map((day) => (
              <Card key={day.id}>
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <IconChip size="sm">
                      <Dumbbell className="size-4" strokeWidth={1.75} />
                    </IconChip>
                    <div className="flex flex-col">
                      <CardTitle>{day.name}</CardTitle>
                      <span className="text-xs text-muted-foreground">
                        {ExerciseCountLabel(day.exercises.length)}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ExerciseList exercises={day.exercises} />
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </PageContainer>
  );
}
