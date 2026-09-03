import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Dumbbell } from "lucide-react";

import { Table } from "@/components/client/data-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getTrainingPlanDetail } from "@/lib/db/queries/training";

function ExerciseCountLabel(count: number) {
  if (count === 1) return "1 cvik";
  if (count >= 2 && count <= 4) return `${count} cviky`;
  return `${count} cviků`;
}

export default async function ClientTrainingPlanPage({
  params,
}: PageProps<"/client/trenink/[assignmentId]/[planId]">) {
  await getCurrentClient();
  const { assignmentId, planId } = await params;

  const plan = await getTrainingPlanDetail(planId);
  if (!plan || plan.assignmentId !== assignmentId) notFound();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-8">
      <Link
        href={`/client/trenink/${assignmentId}`}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Tréninkové plány
      </Link>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-foreground">
            {plan.title}
          </h1>
          {plan.focus && <Badge variant="outline">{plan.focus}</Badge>}
        </div>
        {plan.notes && (
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">
            {plan.notes}
          </p>
        )}
      </div>

      {plan.days.length === 0 ? (
        <Card elevated>
          <CardContent>
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
                <Dumbbell className="size-5" strokeWidth={1.5} />
              </div>
              <p className="text-sm text-muted-foreground">
                Obsah plánu se připravuje — brzy tu najdeš rozpis tréninků.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {plan.days.map((day) => (
            <Card key={day.id} elevated>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
                    <Dumbbell className="size-4" strokeWidth={1.75} />
                  </div>
                  <div className="flex flex-col">
                    <CardTitle>{day.name}</CardTitle>
                    <span className="text-xs text-muted-foreground">
                      {ExerciseCountLabel(day.exercises.length)}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                {day.exercises.map((exercise) => (
                  <div key={exercise.id} className="flex flex-col gap-2">
                    <div>
                      <p className="font-medium text-foreground">{exercise.name}</p>
                      {exercise.notes && (
                        <p className="text-xs text-muted-foreground">
                          {exercise.notes}
                        </p>
                      )}
                    </div>
                    {exercise.sets.length > 0 && (
                      <Table
                        columns={["Sada", "Opakování", "Váha"]}
                        rows={exercise.sets.map((set) => ({
                          key: set.id,
                          cells: [
                            set.label,
                            set.targetReps,
                            set.targetWeightKg !== null
                              ? `${set.targetWeightKg} kg`
                              : "—",
                          ],
                        }))}
                      />
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
