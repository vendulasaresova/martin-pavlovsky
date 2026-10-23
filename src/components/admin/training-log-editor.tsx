"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Clock, Eye, Lock, MoreVertical } from "lucide-react";

import {
  addTrainingExercise,
  addTrainingSet,
  deleteTrainingExercise,
  deleteTrainingSet,
  renameTrainingExercise,
  toggleTrainingSetWarmup,
  updateExerciseRest,
  updateSetLog,
  saveClientExerciseNote,
  updateSetTarget,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { MinSecField } from "@/components/admin/min-sec-field";
import { ExercisePicker, NewExerciseForm } from "@/components/admin/training-plan-days-editor";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ExerciseLibraryItem } from "@/lib/db/queries/exercises";
import type { ExerciseNotes } from "@/lib/db/queries/training";
import type {
  PreviousExerciseSets,
  TrainingPlanExercise,
  TrainingPlanSet,
} from "@/lib/db/queries/training";
import {
  formatRepsInterval,
  formatRestInterval,
  secondsToMinSecInput,
  setsWithWorkingNumber,
} from "@/lib/training-sets";
import { cn } from "@/lib/utils";

const toInput = (value: number | string | null | undefined) =>
  value === null || value === undefined ? "" : String(value).replace(".", ",");
const fmtKg = (kg: number) => kg.toLocaleString("cs-CZ", { maximumFractionDigits: 2 });

// Shared column layout of the header and every série row, Hevy-style:
// série · minule · (kg) · opak. · RPE · (✓). Kg and ✓ only once the
// training has started (log mode) — weight is never planned, the client
// loads it by RPE and by what they lifted last time.
function gridCols(logMode: boolean) {
  return logMode
    ? "grid-cols-[2.25rem_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem]"
    : "grid-cols-[2.25rem_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]";
}

const CELL_INPUT = "h-10 px-1 text-center text-base tabular-nums";

// One série. Before the training: opak./RPE edit the plan's target (the
// planning happens right here, until the training's start time). From the
// start on: kg/opak./RPE log what actually happened, the target and last
// time's weight shown grey as the input's placeholder; ✓ takes them as
// lifted in one tap, a deviation is just typing over it.
function SetRow({
  planId,
  set,
  label,
  repsMode,
  previous,
  logMode,
}: {
  planId: string;
  set: TrainingPlanSet;
  label: string;
  repsMode: TrainingPlanExercise["repsMode"];
  previous: PreviousExerciseSets["sets"][number] | undefined;
  logMode: boolean;
}) {
  const [, startTransition] = useTransition();
  const targetReps = repsMode === "amrap" ? "AMRAP" : formatRepsInterval(repsMode, set.repsFrom, set.repsTo);
  const targetRpe = set.rpeFrom ?? "";

  // Plan mode (targets)
  const [planReps, setPlanReps] = useState(toInput(set.repsFrom));
  const [planRpe, setPlanRpe] = useState(toInput(set.rpeFrom));

  // Log mode (what was lifted)
  const [weight, setWeight] = useState(toInput(set.actualWeightKg));
  const [reps, setReps] = useState(toInput(set.actualReps));
  const [rpe, setRpe] = useState(toInput(set.actualRpe));
  const [saved, setSaved] = useState({ weight, reps, rpe });
  const done = saved.weight !== "" || saved.reps !== "" || saved.rpe !== "";

  function saveLog(next: { weight: string; reps: string; rpe: string }) {
    if (next.weight === saved.weight && next.reps === saved.reps && next.rpe === saved.rpe) return;
    setSaved(next);
    const formData = new FormData();
    formData.set("weightKg", next.weight.replace(",", "."));
    formData.set("reps", next.reps);
    formData.set("rpe", next.rpe.replace(",", "."));
    startTransition(() => updateSetLog(planId, set.id, formData));
  }

  function confirmAsSuggested() {
    const next = {
      weight: weight || (previous?.weightKg != null ? toInput(previous.weightKg) : ""),
      reps: reps || (repsMode === "amrap" ? "" : toInput(set.repsFrom)),
      rpe: rpe || toInput(set.rpeFrom),
    };
    setWeight(next.weight);
    setReps(next.reps);
    setRpe(next.rpe);
    saveLog(next);
  }

  return (
    <div className={cn("grid items-center gap-1.5", gridCols(logMode))}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              className="mx-auto flex size-8 items-center justify-center rounded-full border border-input text-sm font-medium tabular-nums text-foreground hover:bg-muted"
            />
          }
        >
          {label}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem
            onClick={() =>
              startTransition(() => toggleTrainingSetWarmup(planId, set.id, !set.isWarmup))
            }
          >
            {set.isWarmup ? "Pracovní série" : "Zahřívací série (W)"}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => startTransition(() => deleteTrainingSet(planId, set.id))}
          >
            Smazat sérii
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <span className="truncate text-center text-sm text-muted-foreground tabular-nums">
        {previous && (previous.weightKg !== null || previous.reps !== null)
          ? `${previous.weightKg !== null ? `${fmtKg(previous.weightKg)} kg` : "–"} × ${previous.reps ?? "–"}`
          : "—"}
      </span>

      {logMode ? (
        <>
          <Input
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onBlur={() => saveLog({ weight, reps, rpe })}
            inputMode="decimal"
            placeholder={previous?.weightKg != null ? toInput(previous.weightKg) : ""}
            aria-label={`Série ${label}: kg`}
            className={CELL_INPUT}
          />
          <Input
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            onBlur={() => saveLog({ weight, reps, rpe })}
            inputMode="numeric"
            placeholder={targetReps === "—" ? "" : targetReps}
            aria-label={`Série ${label}: opakování`}
            className={CELL_INPUT}
          />
          <Input
            value={rpe}
            onChange={(e) => setRpe(e.target.value)}
            onBlur={() => saveLog({ weight, reps, rpe })}
            inputMode="decimal"
            placeholder={toInput(targetRpe)}
            aria-label={`Série ${label}: RPE`}
            className={CELL_INPUT}
          />
          <button
            type="button"
            onClick={confirmAsSuggested}
            aria-label={done ? "Zapsáno" : "Odcvičeno podle návrhu"}
            className={cn(
              "flex h-10 items-center justify-center rounded-lg transition-colors",
              done ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
            )}
          >
            <Check className="size-5" />
          </button>
        </>
      ) : (
        <>
          <Input
            value={planReps}
            onChange={(e) => setPlanReps(e.target.value)}
            onBlur={() => {
              if (planReps !== toInput(set.repsFrom)) {
                startTransition(() => updateSetTarget(planId, set.id, "reps", planReps));
              }
            }}
            inputMode="numeric"
            placeholder={repsMode === "amrap" ? "AMRAP" : targetReps === "—" ? "opak." : targetReps}
            aria-label={`Série ${label}: cílová opakování`}
            className={CELL_INPUT}
          />
          <Input
            value={planRpe}
            onChange={(e) => setPlanRpe(e.target.value)}
            onBlur={() => {
              if (planRpe !== toInput(set.rpeFrom)) {
                startTransition(() => updateSetTarget(planId, set.id, "rpe", planRpe));
              }
            }}
            inputMode="decimal"
            placeholder="RPE"
            aria-label={`Série ${label}: cílové RPE`}
            className={CELL_INPUT}
          />
        </>
      )}
    </div>
  );
}

function RestChip({ planId, exercise }: { planId: string; exercise: TrainingPlanExercise }) {
  const [open, setOpen] = useState(false);
  const first = exercise.sets.find((set) => !set.isWarmup) ?? exercise.sets[0];
  // One number only (Martin: no ranges for odpočinek on a training); an
  // older range shows just its lower end and is replaced on the next save.
  const seconds = first?.restFromSeconds ?? first?.restToSeconds ?? null;
  const label = seconds !== null ? formatRestInterval(seconds, null) : "—";

  if (open) {
    return (
      <form
        action={async (formData) => {
          await updateExerciseRest(planId, exercise.id, formData);
          setOpen(false);
        }}
        className="flex items-center gap-1.5"
      >
        <MinSecField
          name="restFrom"
          defaultValue={secondsToMinSecInput(seconds)}
          placeholder="2:00"
          className="w-24 text-sm"
        />
        <Button type="submit" size="sm">
          Uložit
        </Button>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-sm"
    >
      <Clock className="size-4" />
      Odpočinek: {label === "—" ? "nastavit" : label}
    </button>
  );
}

// One standing poznámka for this cvik (client_exercise_notes), shown on
// every training with the cvik, past and future: an always-open field,
// "(Přidat poznámku)" in light grey while empty, saved on its own when you
// tap away, with a short "Uloženo".
function NoteField({
  planId,
  exerciseName,
  audience,
  initialNote,
  placeholder,
  icon,
  autoFocus = false,
}: {
  planId: string;
  exerciseName: string;
  audience: "private" | "client";
  initialNote: string;
  placeholder: string;
  icon: React.ReactNode;
  autoFocus?: boolean;
}) {
  const [saved, setSaved] = useState(initialNote);
  const [draft, setDraft] = useState(initialNote);
  const [justSaved, setJustSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function save() {
    const text = draft.trim();
    if (text === saved) return;
    startTransition(async () => {
      const result = await saveClientExerciseNote(planId, exerciseName, audience, text);
      if (!result.ok) return;
      setSaved(text);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-2">
        <span className="mt-2.5 shrink-0 text-muted-foreground">{icon}</span>
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          placeholder={placeholder}
          rows={1}
          autoFocus={autoFocus}
          aria-label={placeholder}
          className="min-h-10 resize-none text-base field-sizing-content placeholder:text-muted-foreground/60"
        />
      </div>
      {(pending || justSaved) && (
        <span className="ml-6 inline-flex items-center gap-1 text-xs text-muted-foreground">
          {pending ? (
            "Ukládám…"
          ) : (
            <>
              <Check className="size-3.5 text-emerald-600" />
              Uloženo
            </>
          )}
        </span>
      )}
    </div>
  );
}

// The cvik's two standing notes: the trainer's private one, always open,
// and the vzkaz for the client behind a button until it has content (so a
// card doesn't show two empty fields every time).
function NoteSection({
  planId,
  exerciseName,
  privateNote,
  clientNote,
}: {
  planId: string;
  exerciseName: string;
  privateNote: string;
  clientNote: string;
}) {
  const [showClientNote, setShowClientNote] = useState(!!clientNote);
  if (!exerciseName) return null;

  return (
    <div className="flex flex-col gap-2">
      <NoteField
        planId={planId}
        exerciseName={exerciseName}
        audience="private"
        initialNote={privateNote}
        placeholder="(Přidat poznámku jen pro sebe)"
        icon={<Lock className="size-4" aria-label="Jen pro tebe" />}
      />
      {showClientNote ? (
        <NoteField
          planId={planId}
          exerciseName={exerciseName}
          audience="client"
          initialNote={clientNote}
          placeholder="(Vzkaz pro klienta, uvidí ho u cviku)"
          icon={<Eye className="size-4" aria-label="Vidí klient" />}
          autoFocus={!clientNote}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowClientNote(true)}
          className="ml-6 inline-flex w-fit items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-sm"
        >
          <Eye className="size-4" />
          Vzkaz pro klienta
        </button>
      )}
    </div>
  );
}

function ExerciseCard({
  planId,
  exercise,
  exerciseLibrary,
  previous,
  notes,
  logMode,
}: {
  planId: string;
  exercise: TrainingPlanExercise;
  exerciseLibrary: ExerciseLibraryItem[];
  previous: PreviousExerciseSets | undefined;
  notes: ExerciseNotes;
  logMode: boolean;
}) {
  const [picking, setPicking] = useState(exercise.name === "");
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:p-4">
      <div className="flex items-center gap-2">
        {picking ? (
          <div className="flex-1">
            <ExercisePicker
              exercises={exerciseLibrary}
              currentName={exercise.name || undefined}
              disabled={pending}
              pending={pending}
              onSelect={(name) =>
                startTransition(async () => {
                  await renameTrainingExercise(planId, exercise.id, name);
                  setPicking(false);
                })
              }
            />
          </div>
        ) : (
          <span className="flex-1 text-base font-semibold">{exercise.name}</span>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label="Možnosti cviku"
                className="flex size-9 items-center justify-center rounded-full hover:bg-muted"
              />
            }
          >
            <MoreVertical className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setPicking(true)}>Změnit cvik</DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                if (window.confirm("Smazat tento cvik i všechny jeho série?")) {
                  startTransition(() => deleteTrainingExercise(planId, exercise.id));
                }
              }}
            >
              Smazat cvik
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {exercise.name === "" && <NewExerciseForm planId={planId} exerciseId={exercise.id} />}

      <div className="flex flex-wrap gap-2">
        <RestChip planId={planId} exercise={exercise} />
      </div>
      <NoteSection
        // Remount on a cvik swap, the notes belong to the cvik's name.
        key={exercise.name}
        planId={planId}
        exerciseName={exercise.name}
        privateNote={notes.private[exercise.name] ?? ""}
        clientNote={notes.client[exercise.name] ?? ""}
      />

      {exercise.sets.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div
            className={cn(
              "grid gap-1.5 text-center text-[11px] font-medium text-muted-foreground uppercase",
              gridCols(logMode)
            )}
          >
            <span>Série</span>
            <span>Minule</span>
            {logMode && <span>Kg</span>}
            <span>Opak.</span>
            <span>RPE</span>
            {logMode && <span aria-label="Odcvičeno">✓</span>}
          </div>
          {setsWithWorkingNumber(exercise.sets).map(({ set, workingNumber }, i) => (
            <SetRow
              // Remount when the values change from elsewhere (série 1's
              // cascade), the inputs read their initial value only once.
              key={`${set.id}:${set.repsFrom}:${set.rpeFrom}:${set.isWarmup}`}
              planId={planId}
              set={set}
              label={set.isWarmup ? "W" : String(workingNumber)}
              repsMode={exercise.repsMode}
              previous={previous?.sets[i]}
              logMode={logMode}
            />
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="secondary"
        className="h-10 w-full"
        disabled={pending}
        onClick={() => startTransition(() => addTrainingSet(planId, exercise.id))}
      >
        + Přidat sérii
      </Button>
    </div>
  );
}

// A booked training's one screen, modelled on Hevy (Martin, 2026-10):
// planning and logging in the same place, switched by time rather than a
// toggle — before the training starts, opak./RPE are the plan's targets
// (planning on the day itself is fine until the start time); from the
// start on, kg/opak./RPE log what actually happened. Plány (for clients
// who bought one) keep the detailed plan editor instead.
export function TrainingSessionEditor({
  planId,
  dayId,
  exercises,
  exerciseLibrary,
  previous,
  notes,
  logMode,
  earlyLog,
  startsAt,
  baseHref,
}: {
  planId: string;
  dayId: string | null;
  exercises: TrainingPlanExercise[];
  exerciseLibrary: ExerciseLibraryItem[];
  previous: Record<string, PreviousExerciseSets>;
  // The client's standing poznámky per cvik name (private + vzkazy).
  notes: ExerciseNotes;
  logMode: boolean;
  // Logging before the planned start ("Začít zapisovat už teď").
  earlyLog: boolean;
  startsAt: Date | null;
  baseHref: string;
}) {
  const [pending, startTransition] = useTransition();
  const startLabel = startsAt
    ? `${startsAt.toLocaleDateString("cs-CZ", { weekday: "short", day: "numeric", month: "numeric" })} v ${startsAt.toLocaleTimeString("cs-CZ", { hour: "numeric", minute: "2-digit" })}`
    : null;

  return (
    <div className="flex flex-col gap-4">
      {earlyLog ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm">
          <span>Zapisuješ před plánovaným začátkem ({startLabel}).</span>
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href={baseHref} />}>
            Zpět k plánování
          </Button>
        </div>
      ) : logMode ? (
        <p className="text-sm text-muted-foreground">
          Zapisuj, co se odcvičilo. Šedě je cíl z plánu a váha z minula, ✓ ho potvrdí.
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm">
          <span>
            {startLabel ? `Trénink začíná ${startLabel}. ` : ""}Do té doby plánuješ cílová opakování a
            RPE.
          </span>
          {startsAt && (
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href={`${baseHref}?zapis=1`} />}
            >
              Začít zapisovat už teď
            </Button>
          )}
        </div>
      )}
      {exercises.map((exercise) => (
        <ExerciseCard
          key={exercise.id}
          planId={planId}
          exercise={exercise}
          exerciseLibrary={exerciseLibrary}
          previous={previous[exercise.name]}
          notes={notes}
          logMode={logMode}
        />
      ))}
      {dayId && (
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full"
          disabled={pending}
          onClick={() => startTransition(() => addTrainingExercise(planId, dayId))}
        >
          + Přidat cvik
        </Button>
      )}
    </div>
  );
}
