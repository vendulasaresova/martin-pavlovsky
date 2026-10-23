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
  updateExerciseRepsMode,
  updateExerciseRestMode,
  updateExerciseRpeMode,
  updateTrainingExercise,
  updateTrainingSet,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { AutoSubmitTextField } from "@/components/admin/auto-submit-text-field";
import { FormSelect } from "@/components/admin/form-select";
import { MinSecField } from "@/components/admin/min-sec-field";
import { RpeRangeFields, RpeSelectField } from "@/components/admin/rpe-select-field";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import type { ExerciseLibraryItem } from "@/lib/db/queries/exercises";
import type {
  LastExercisePerformance,
  RepsMode,
  RestMode,
  RpeMode,
  TrainingPlanDay,
  TrainingPlanSet,
} from "@/lib/db/queries/training";
import {
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUP_OPTIONS,
} from "@/lib/exercise-library-options";
import { secondsToMinSecInput, setsWithWorkingNumber } from "@/lib/training-sets";
import { cn } from "@/lib/utils";

const REPS_MODE_OPTIONS: { value: RepsMode; label: string }[] = [
  { value: "single", label: "Číslo" },
  { value: "range", label: "Rozsah" },
  { value: "amrap", label: "AMRAP" },
];

const REST_MODE_OPTIONS: { value: RestMode; label: string }[] = [
  { value: "single", label: "Číslo" },
  { value: "range", label: "Rozsah" },
];

const RPE_MODE_OPTIONS: { value: RpeMode; label: string }[] = [
  { value: "single", label: "Číslo" },
  { value: "range", label: "Rozsah" },
];

// Per-exercise mode selects (not per-série) — every série of this exercise
// reads/renders reps/rest according to these, see SetRow. Fires immediately,
// same "no separate submit" spirit as the rest of this file.
function ModeSelect<Mode extends string>({
  mode,
  options,
  onChange,
}: {
  mode: Mode;
  options: { value: Mode; label: string }[];
  onChange: (mode: Mode) => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      items={options}
      value={mode}
      disabled={pending}
      onValueChange={(value) => value && startTransition(() => onChange(value as Mode))}
    >
      <SelectTrigger size="sm" className="h-6 py-0 text-xs font-normal normal-case">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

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
// every other série. repsMode/restMode are the parent exercise's own
// settings (see ExerciseBlock/SetsList) — they decide how many fields (0/1/2)
// render here, but every field keeps the same name (repsFrom/repsTo,
// restFrom/restTo) regardless of mode, so updateTrainingSet doesn't need to
// know the mode itself, only what was actually submitted.
function SetRow({
  planId,
  set,
  workingNumber,
  repsMode,
  restMode,
  rpeMode,
}: {
  planId: string;
  set: TrainingPlanSet;
  workingNumber: number;
  repsMode: RepsMode;
  restMode: RestMode;
  rpeMode: RpeMode;
}) {
  // Only the first working (non-warmup) série cascades its reps/rest
  // forward to later, not-yet-individually-edited working séries (see
  // updateTrainingSet) — a warm-up never cascades, and never a target
  // either, since it's always filled in by hand.
  const isFirstWorkingSet = !set.isWarmup && workingNumber === 1;

  return (
    <form
      action={updateTrainingSet.bind(null, planId, set.id, isFirstWorkingSet)}
      className={SET_ROW_GRID}
    >
      <SetLabelToggle planId={planId} set={set} workingNumber={workingNumber} />
      {repsMode === "amrap" ? (
        <span className="text-sm text-muted-foreground">AMRAP</span>
      ) : repsMode === "range" ? (
        <div className="flex items-center gap-1">
          <AutoSubmitTextField
            name="repsFrom"
            type="number"
            min="0"
            inputMode="numeric"
            defaultValue={set.repsFrom?.toString() ?? ""}
            placeholder="6"
            className="min-w-0 flex-1 px-1.5 text-sm"
          />
          <span className="text-xs text-muted-foreground">–</span>
          <AutoSubmitTextField
            name="repsTo"
            type="number"
            min="0"
            inputMode="numeric"
            defaultValue={set.repsTo?.toString() ?? ""}
            placeholder="8"
            className="min-w-0 flex-1 px-1.5 text-sm"
          />
        </div>
      ) : (
        <AutoSubmitTextField
          name="repsFrom"
          type="number"
          min="0"
          inputMode="numeric"
          defaultValue={set.repsFrom?.toString() ?? ""}
          placeholder="8"
          className="text-sm"
        />
      )}
      <div className="flex items-center gap-1">
        <MinSecField
          name="restFrom"
          defaultValue={secondsToMinSecInput(set.restFromSeconds)}
          placeholder="1:30"
          className="text-sm"
        />
        {restMode === "range" && (
          <>
            <span className="text-xs text-muted-foreground">–</span>
            <MinSecField
              name="restTo"
              defaultValue={secondsToMinSecInput(set.restToSeconds)}
              placeholder="2:30"
              className="text-sm"
            />
          </>
        )}
      </div>
      <div className="flex items-center gap-1">
        {rpeMode === "range" ? (
          <RpeRangeFields
            nameFrom="rpeFrom"
            nameTo="rpeTo"
            defaultFrom={set.rpeFrom ?? ""}
            defaultTo={set.rpeTo ?? ""}
            className="flex-1"
          />
        ) : (
          <RpeSelectField name="rpeFrom" defaultValue={set.rpeFrom ?? ""} className="flex-1" />
        )}
      </div>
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
// time. This is now the permanent "Název cviku" field for every exercise,
// not just a freshly-created one: opening it (a click, or clearing the
// text) shows the current name marked as selected — when it matches a
// catalogue entry — alongside every other cvik to switch to. Picking an
// item fires immediately (no separate submit button, same spirit as
// FormSelect's autoSubmit).
export function ExercisePicker({
  exercises,
  currentName,
  disabled,
  pending,
  onSelect,
}: {
  exercises: ExerciseLibraryItem[];
  currentName?: string;
  disabled?: boolean;
  pending?: boolean;
  onSelect: (name: string) => void;
}) {
  const options: ExerciseOption[] = exercises.map((e) => ({
    value: e.id,
    label: e.name,
    muscleGroup: e.muscleGroup,
  }));
  const [selected, setSelected] = useState<ExerciseOption | null>(
    () => options.find((o) => o.label === currentName) ?? null
  );

  return (
    <Combobox
      items={options}
      value={selected}
      defaultInputValue={currentName}
      isItemEqualToValue={(a, b) => a.value === b.value}
      onValueChange={(item) => {
        if (!item) return;
        onSelect(item.label);
        setSelected(item);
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
export function NewExerciseForm({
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
  repsMode,
  restMode,
  rpeMode,
}: {
  planId: string;
  exerciseId: string;
  sets: TrainingPlanSet[];
  repsMode: RepsMode;
  restMode: RestMode;
  rpeMode: RpeMode;
}) {
  const rows = setsWithWorkingNumber(sets);

  return (
    <div className="flex flex-col gap-2">
      {sets.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className={cn(SET_ROW_GRID, "items-center text-xs text-muted-foreground")}>
            <span>Série</span>
            <div className="flex flex-wrap items-center gap-1">
              <span>Opakování</span>
              <ModeSelect
                mode={repsMode}
                options={REPS_MODE_OPTIONS}
                onChange={(mode) => updateExerciseRepsMode(planId, exerciseId, mode)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span>Odpočinek</span>
              <ModeSelect
                mode={restMode}
                options={REST_MODE_OPTIONS}
                onChange={(mode) => updateExerciseRestMode(planId, exerciseId, mode)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span>RPE</span>
              <ModeSelect
                mode={rpeMode}
                options={RPE_MODE_OPTIONS}
                onChange={(mode) => updateExerciseRpeMode(planId, exerciseId, mode)}
              />
            </div>
            <span />
          </div>
          {rows.map(({ set, workingNumber }) => (
            <div key={set.id} className="flex flex-col gap-1">
            <SetRow
              // Row fields (AutoSubmitTextField/MinSecField) are
              // uncontrolled-from-defaultValue, so an update that comes
              // from somewhere OTHER than this row's own form — the série 1
              // cascade writing into a later série's reps/rest — never shows
              // up without this: React reuses the existing DOM node on a
              // key={set.id}-only remount, and defaultValue only applies once,
              // at mount. Folding the changing fields into the key forces a
              // remount (fresh defaultValue) exactly when they change from
              // outside this row. Same fix as FoodItemRow in
              // nutrition-plan-editor.tsx.
              key={`${set.id}:${set.repsFrom}:${set.repsTo}:${set.restFromSeconds}:${set.restToSeconds}:${set.rpeFrom}:${set.rpeTo}`}
              planId={planId}
              set={set}
              workingNumber={workingNumber}
              repsMode={repsMode}
              restMode={restMode}
              rpeMode={rpeMode}
            />
            </div>
          ))}
        </div>
      )}

      <AddSetButton planId={planId} exerciseId={exerciseId} />
    </div>
  );
}

// The "Název cviku" field is always the searchable ExercisePicker now, not
// just for a freshly-created exercise (see addTrainingExercise, which starts
// one with name "") — clicking it (or clearing the text) opens the same
// catalogue search, pre-marked with whatever name is already set, so
// renaming an existing cvik works the same way as picking one for a brand
// new card. Picking fires renameTrainingExercise immediately, no separate
// "Uložit" for the name; notes stay their own small save (nothing about them
// needs to be instant).
function ExerciseBlock({
  planId,
  exercise,
  exerciseLibrary,
  isInstance,
  lastPerformance,
}: {
  planId: string;
  exercise: {
    id: string;
    name: string;
    notes: string | null;
    repsMode: RepsMode;
    restMode: RestMode;
    rpeMode: RpeMode;
    sets: TrainingPlanSet[];
  };
  exerciseLibrary: ExerciseLibraryItem[];
  isInstance: boolean;
  lastPerformance?: LastExercisePerformance;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-white p-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <ExercisePicker
            exercises={exerciseLibrary}
            currentName={exercise.name || undefined}
            disabled={pending}
            pending={pending}
            onSelect={(name) =>
              startTransition(() => renameTrainingExercise(planId, exercise.id, name))
            }
          />
          <DeleteIconButton
            label="Smazat cvik"
            confirmMessage="Smazat tento cvik i všechny jeho série?"
            onDelete={() => deleteTrainingExercise(planId, exercise.id)}
          />
        </div>

        {exercise.name === "" && (
          <NewExerciseForm planId={planId} exerciseId={exercise.id} />
        )}

        {isInstance && lastPerformance && (
          <p className="text-xs text-muted-foreground">
            Naposledy ({new Date(`${lastPerformance.date}T00:00:00`).toLocaleDateString("cs-CZ")}):{" "}
            <span className="font-medium text-foreground">
              {lastPerformance.weightKg.toLocaleString("cs-CZ")} kg
              {lastPerformance.reps !== null && ` × ${lastPerformance.reps}`}
            </span>
            {lastPerformance.note && ` · ${lastPerformance.note}`}
          </p>
        )}

        <form
          action={updateTrainingExercise.bind(null, planId, exercise.id)}
          className="flex items-center gap-2"
        >
          <Input
            name="notes"
            defaultValue={exercise.notes ?? ""}
            placeholder="Poznámka ke cviku (nepovinné)"
            className="text-sm"
          />
          <Button type="submit" size="sm" variant="outline">
            Uložit
          </Button>
        </form>
      </div>

      <SetsList
        planId={planId}
        exerciseId={exercise.id}
        sets={exercise.sets}
        repsMode={exercise.repsMode}
        restMode={exercise.restMode}
        rpeMode={exercise.rpeMode}
      />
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
  isInstance,
  lastPerformanceByExerciseName,
}: {
  planId: string;
  days: TrainingPlanDay[];
  exerciseLibrary: ExerciseLibraryItem[];
  // Mini-log fields only render on an instance (a rutina template was
  // never actually performed) — see schema.ts's trainingPlans.sourcePlanId.
  isInstance: boolean;
  lastPerformanceByExerciseName: Map<string, LastExercisePerformance>;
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
          isInstance={isInstance}
          lastPerformance={lastPerformanceByExerciseName.get(exercise.name)}
        />
      ))}

      <AddExerciseButton planId={planId} dayId={day.id} />
    </div>
  );
}
