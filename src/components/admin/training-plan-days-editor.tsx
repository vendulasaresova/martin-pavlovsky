"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

import {
  addTrainingDay,
  addTrainingExercise,
  addTrainingSet,
  deleteTrainingDay,
  deleteTrainingExercise,
  deleteTrainingSet,
  updateTrainingDayName,
  updateTrainingExercise,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { AutoSubmitTextField } from "@/components/admin/auto-submit-text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TrainingPlanDay } from "@/lib/db/queries/training";

export function DeleteIconButton({
  label,
  confirmMessage,
  onDelete,
}: {
  label: string;
  confirmMessage: string;
  onDelete: () => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      onClick={() => {
        if (!confirm(confirmMessage)) return;
        startTransition(onDelete);
      }}
    >
      <Trash2 />
      <span className="sr-only">{label}</span>
    </Button>
  );
}

function SetsTable({
  planId,
  exerciseId,
  sets,
}: {
  planId: string;
  exerciseId: string;
  sets: { id: string; label: string; targetReps: string; targetWeightKg: number | null }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {sets.length > 0 && (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="w-12 py-1 font-medium">Sada</th>
              <th className="py-1 font-medium">Opakování</th>
              <th className="py-1 font-medium">Váha</th>
              <th className="py-1" />
            </tr>
          </thead>
          <tbody>
            {sets.map((set) => (
              <tr key={set.id} className="border-t">
                <td className="py-1.5 font-medium">{set.label}</td>
                <td className="py-1.5 tabular-nums">{set.targetReps}</td>
                <td className="py-1.5 tabular-nums">
                  {set.targetWeightKg !== null ? `${set.targetWeightKg} kg` : "—"}
                </td>
                <td className="py-1.5 text-right">
                  <DeleteIconButton
                    label="Smazat sadu"
                    confirmMessage="Smazat tuto sadu?"
                    onDelete={() => deleteTrainingSet(planId, set.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <form
        action={addTrainingSet.bind(null, planId, exerciseId)}
        className="flex items-end gap-2"
      >
        <div className="flex w-16 flex-col gap-1">
          <Label className="text-xs">Sada</Label>
          <Input name="label" placeholder="1" required />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <Label className="text-xs">Opakování</Label>
          <Input name="targetReps" placeholder="8 nebo 6-8" required />
        </div>
        <div className="flex w-24 flex-col gap-1">
          <Label className="text-xs">Váha (kg)</Label>
          <Input name="targetWeightKg" type="number" min="0" step="1" />
        </div>
        <Button type="submit" size="sm" variant="outline">
          + Sada
        </Button>
      </form>
    </div>
  );
}

function ExerciseBlock({
  planId,
  exercise,
}: {
  planId: string;
  exercise: {
    id: string;
    name: string;
    notes: string | null;
    sets: { id: string; label: string; targetReps: string; targetWeightKg: number | null }[];
  };
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
      <form
        action={updateTrainingExercise.bind(null, planId, exercise.id)}
        className="flex items-start gap-2"
      >
        <div className="flex flex-1 flex-col gap-2">
          <Input
            name="name"
            defaultValue={exercise.name}
            placeholder="Název cviku"
            className="font-medium"
            required
          />
          <Input
            name="notes"
            defaultValue={exercise.notes ?? ""}
            placeholder="Poznámka ke cviku (nepovinné)"
            className="text-sm"
          />
        </div>
        <Button type="submit" size="sm" variant="outline">
          Uložit
        </Button>
        <DeleteIconButton
          label="Smazat cvik"
          confirmMessage="Smazat tento cvik i všechny jeho sady?"
          onDelete={() => deleteTrainingExercise(planId, exercise.id)}
        />
      </form>

      <SetsTable planId={planId} exerciseId={exercise.id} sets={exercise.sets} />
    </div>
  );
}

function DayCard({ planId, day }: { planId: string; day: TrainingPlanDay }) {
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <form
          action={updateTrainingDayName.bind(null, planId, day.id)}
          className="flex items-center gap-2"
        >
          <AutoSubmitTextField
            name="name"
            defaultValue={day.name}
            className="text-lg font-medium"
          />
          <DeleteIconButton
            label="Smazat den"
            confirmMessage="Smazat celý tento den, včetně cviků a sad?"
            onDelete={() => deleteTrainingDay(planId, day.id)}
          />
        </form>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {day.exercises.map((exercise) => (
          <ExerciseBlock key={exercise.id} planId={planId} exercise={exercise} />
        ))}

        <form
          action={addTrainingExercise.bind(null, planId, day.id)}
          className="flex items-center gap-2"
        >
          <Input name="name" placeholder="Nový cvik…" className="flex-1" required />
          <Button type="submit" size="sm" variant="outline">
            + Cvik
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function TrainingPlanDaysEditor({
  planId,
  days,
}: {
  planId: string;
  days: TrainingPlanDay[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {days.map((day) => (
        <DayCard key={day.id} planId={planId} day={day} />
      ))}

      <form
        action={addTrainingDay.bind(null, planId)}
        className="flex items-center gap-2"
      >
        <Input name="name" placeholder="Nový den (např. Den A, Push…)" className="flex-1" required />
        <Button type="submit" variant="outline">
          + Přidat den
        </Button>
      </form>
    </div>
  );
}
