"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

import {
  addTrainingExercise,
  addTrainingSet,
  createLibraryExercise,
  deleteTrainingExercise,
  deleteTrainingSet,
  renameTrainingExercise,
  toggleTrainingSetWarmup,
  updateTrainingExercise,
  updateTrainingSet,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { AutoSubmitTextField } from "@/components/admin/auto-submit-text-field";
import { FormSelect } from "@/components/admin/form-select";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import type { ExerciseLibraryItem } from "@/lib/db/queries/exercises";
import type { TrainingPlanDay, TrainingPlanSet } from "@/lib/db/queries/training";
import {
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
} from "@/lib/exercise-library-options";
import { secondsToMinSecInput, setsWithWorkingNumber } from "@/lib/training-sets";
import { cn } from "@/lib/utils";

// A grid, not a <table> — each série's fields are their own tiny form
// (see SetRow), and a <form> can't wrap a subset of a <tr>'s cells.
const SET_ROW_GRID = "grid grid-cols-[2.5rem_1fr_1.4fr_1fr_2rem] items-center gap-2";

// Shared by every "delete one row" spot across admin (training days/
// exercises/sets, nutrition foods/meals/recipes, measurements, events,
// clients, lectures, services, consultations, ...) — fixing the confirm
// step and success feedback here covers all of them at once.
export function DeleteIconButton({
  label,
  confirmMessage,
  onDelete,
}: {
  label: string;
  confirmMessage: string;
  onDelete: () => Promise<void>;
}) {
  return (
    <ConfirmDialog
      trigger={<Button type="button" variant="ghost" size="icon-sm" />}
      title={confirmMessage}
      confirmLabel="Smazat"
      onConfirm={async () => {
        await onDelete();
        toast.success("Smazáno.");
      }}
    >
      <Trash2 />
      <span className="sr-only">{label}</span>
    </ConfirmDialog>
  );
}

// Click to flip warm-up ↔ working — see TrainingPlanSet.isWarmup. Working
// sets show their computed position (see SetsList); warm-ups always show
// "W", excluded from that numbering.
function SetLabelToggle({
  planId,
  set,
  workingNumber,
}: {
  planId: string;
  set: TrainingPlanSet;
  workingNumber: number;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(() => toggleTrainingSetWarmup(planId, set.id, !set.isWarmup))
      }
      title={
        set.isWarmup
          ? "Zahřívací série — klikni pro pracovní"
          : "Pracovní série — klikni pro zahřívací"
      }
      className="flex size-7 items-center justify-center rounded-full border border-input text-sm font-medium tabular-nums text-foreground transition-colors hover:bg-muted disabled:opacity-50"
    >
      {set.isWarmup ? "W" : workingNumber}
    </button>
  );
}

// One tiny auto-submitting form per série — reps/interval odpočinku/RPE
// all save together on blur (see AutoSubmitTextField), independently of
// every other série.
function SetRow({
  planId,
  set,
  workingNumber,
}: {
  planId: string;
  set: TrainingPlanSet;
  workingNumber: number;
}) {
  return (
    <form action={updateTrainingSet.bind(null, planId, set.id)} className={SET_ROW_GRID}>
      <SetLabelToggle planId={planId} set={set} workingNumber={workingNumber} />
      <AutoSubmitTextField
        name="targetReps"
        defaultValue={set.targetReps ?? ""}
        placeholder="8 nebo 6-8"
        className="text-sm"
      />
      <div className="flex items-center gap-1">
        <AutoSubmitTextField
          name="restFrom"
          defaultValue={secondsToMinSecInput(set.restFromSeconds)}
          placeholder="1:30"
          className="text-sm"
        />
        <span className="text-xs text-muted-foreground">–</span>
        <AutoSubmitTextField
          name="restTo"
          defaultValue={secondsToMinSecInput(set.restToSeconds)}
          placeholder="2:30"
          className="text-sm"
        />
      </div>
      <AutoSubmitTextField
        name="rpe"
        defaultValue={set.rpe ?? ""}
        placeholder="7-8"
        className="text-sm"
      />
      <DeleteIconButton
        label="Smazat sérii"
        confirmMessage="Smazat tuto sérii?"
        onDelete={() => deleteTrainingSet(planId, set.id)}
      />
    </form>
  );
}

type ExerciseOption = { value: string; label: string; muscleGroup: string };

// Searchable select over the shared exercise_library catalogue — keeps cvik
// names consistent across every plan instead of retyping free text each
// time. Picking an item fires immediately (no separate submit button, same
// spirit as FormSelect's autoSubmit) — the caller adds the exercise right
// away; selection then resets so the field is ready for the next pick.
function ExercisePicker({
  exercises,
  disabled,
  pending,
  onSelect,
}: {
  exercises: ExerciseLibraryItem[];
  disabled?: boolean;
  pending?: boolean;
  onSelect: (name: string) => void;
}) {
  const options: ExerciseOption[] = exercises.map((e) => ({
    value: e.id,
    label: e.name,
    muscleGroup: e.muscleGroup,
  }));
  const [selected, setSelected] = useState<ExerciseOption | null>(null);

  return (
    <Combobox
      items={options}
      value={selected}
      isItemEqualToValue={(a, b) => a.value === b.value}
      onValueChange={(item) => {
        if (!item) return;
        onSelect(item.label);
        setSelected(null);
      }}
    >
      <ComboboxInput
        placeholder={pending ? "Přidávám…" : "Vyber cvik"}
        className="flex-1"
        disabled={disabled}
      />
      <ComboboxContent>
        <ComboboxEmpty>Žádný cvik nenalezen.</ComboboxEmpty>
        <ComboboxList>
          {(item: ExerciseOption) => (
            <ComboboxItem key={item.value} value={item}>
              {item.label}{" "}
              <span className="text-muted-foreground">· {item.muscleGroup}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

// Escape hatch for when the wanted cvik isn't in the library yet — adds it
// to the shared catalogue and names the already-created blank exercise (see
// ExerciseBlock) with it in one step, same idea as NewFoodForm in
// nutrition-plan-editor.tsx. Called directly (useTransition), not a <form
// action> — once it succeeds, exercise.name stops being "" and ExerciseBlock
// switches to its normal card on its own, so this form just unmounts.
function NewExerciseForm({
  planId,
  exerciseId,
}: {
  planId: string;
  exerciseId: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [muscleGroup, setMuscleGroup] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-fit"
        onClick={() => setOpen(true)}
      >
        + Nový cvik do knihovny
      </Button>
    );
  }

  const canSubmit = name.trim().length > 0 && !!muscleGroup && !!equipment;

  return (
    <div className="flex items-end gap-2 rounded-lg border border-dashed border-border p-2">
      <div className="flex flex-1 flex-col gap-1">
        <Label className="text-xs">Název</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Bulharský dřep"
          disabled={pending}
        />
      </div>
      <div className="flex w-40 flex-col gap-1">
        <Label className="text-xs">Svalová partie</Label>
        <FormSelect
          name="muscleGroup"
          placeholder="Vyber"
          options={MUSCLE_GROUP_OPTIONS}
          onValueChange={setMuscleGroup}
        />
      </div>
      <div className="flex w-40 flex-col gap-1">
        <Label className="text-xs">Vybavení</Label>
        <FormSelect
          name="equipment"
          placeholder="Vyber"
          options={EQUIPMENT_OPTIONS}
          onValueChange={setEquipment}
        />
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={!canSubmit || pending}
        onClick={() =>
          startTransition(() =>
            createLibraryExercise(planId, exerciseId, name.trim(), muscleGroup!, equipment!)
          )
        }
      >
        {pending ? "Přidávám…" : "Přidat do plánu"}
      </Button>
    </div>
  );
}

function AddSetButton({ planId, exerciseId }: { planId: string; exerciseId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="w-fit"
      disabled={pending}
      onClick={() => startTransition(() => addTrainingSet(planId, exerciseId))}
    >
      {pending ? "Přidávám…" : "+ Přidat sérii"}
    </Button>
  );
}

function SetsList({
  planId,
  exerciseId,
  sets,
}: {
  planId: string;
  exerciseId: string;
  sets: TrainingPlanSet[];
}) {
  const rows = setsWithWorkingNumber(sets);

  return (
    <div className="flex flex-col gap-2">
      {sets.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className={cn(SET_ROW_GRID, "text-xs text-muted-foreground")}>
            <span>Série</span>
            <span>Opakování</span>
            <span>Odpočinek</span>
            <span>RPE</span>
            <span />
          </div>
          {rows.map(({ set, workingNumber }) => (
            <SetRow
              key={set.id}
              planId={planId}
              set={set}
              workingNumber={workingNumber}
            />
          ))}
        </div>
      )}

      <AddSetButton planId={planId} exerciseId={exerciseId} />
    </div>
  );
}

// A freshly-created exercise (see addTrainingExercise) starts with name ""
// — until it has a real name, this shows the searchable ExercisePicker where
// the name field normally goes, so there's no separate "picking a name"
// step/shape before the real card: it's the exact same card throughout,
// sets and all. The moment a name is picked (ExercisePicker or "+ Nový cvik
// do knihovny"), exercise.name stops being "" and this switches to the
// ordinary editable-name form on its own.
function ExerciseBlock({
  planId,
  exercise,
  exerciseLibrary,
}: {
  planId: string;
  exercise: {
    id: string;
    name: string;
    notes: string | null;
    sets: TrainingPlanSet[];
  };
  exerciseLibrary: ExerciseLibraryItem[];
}) {
  const [pending, startTransition] = useTransition();
  const isUnnamed = exercise.name === "";

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-white p-3">
      {isUnnamed ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <ExercisePicker
              exercises={exerciseLibrary}
              disabled={pending}
              pending={pending}
              onSelect={(name) =>
                startTransition(() => renameTrainingExercise(planId, exercise.id, name))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => startTransition(() => deleteTrainingExercise(planId, exercise.id))}
            >
              Zrušit
            </Button>
          </div>
          <NewExerciseForm planId={planId} exerciseId={exercise.id} />
        </div>
      ) : (
        <form
          action={updateTrainingExercise.bind(null, planId, exercise.id)}
          className="flex flex-col gap-2"
        >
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
          <div className="flex items-center justify-end gap-2">
            <DeleteIconButton
              label="Smazat cvik"
              confirmMessage="Smazat tento cvik i všechny jeho série?"
              onDelete={() => deleteTrainingExercise(planId, exercise.id)}
            />
            <Button type="submit" size="sm" variant="outline">
              Uložit
            </Button>
          </div>
        </form>
      )}

      <SetsList planId={planId} exerciseId={exercise.id} sets={exercise.sets} />
    </div>
  );
}

// Same dashed "add" tile as AddTrainingPlanButton — clicking it creates a
// real (blank) exercise immediately (see addTrainingExercise), no dialog or
// intermediate step in between.
function AddExerciseButton({ planId, dayId }: { planId: string; dayId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => addTrainingExercise(planId, dayId))}
      className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-dashed border-input px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-50"
    >
      {pending ? "Přidávám…" : "+ Přidat cvik"}
    </button>
  );
}

// "Days" aren't their own concept in this UI — one plan variant ("Trénink
// 1 – Nohy") is what used to be a day, so a plan only ever has the single
// day createTrainingPlan already created for it. Exercises are added
// straight onto the plan, no separate "name a day first" step.
export function TrainingPlanDaysEditor({
  planId,
  days,
  exerciseLibrary,
}: {
  planId: string;
  days: TrainingPlanDay[];
  exerciseLibrary: ExerciseLibraryItem[];
}) {
  const day = days[0];
  if (!day) return null;

  return (
    <div className="flex flex-col gap-4">
      {day.exercises.map((exercise) => (
        <ExerciseBlock
          key={exercise.id}
          planId={planId}
          exercise={exercise}
          exerciseLibrary={exerciseLibrary}
        />
      ))}

      <AddExerciseButton planId={planId} dayId={day.id} />
    </div>
  );
}
