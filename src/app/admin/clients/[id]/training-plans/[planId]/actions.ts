"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { createClient } from "@/lib/supabase/server";
import { parseMinSecInput } from "@/lib/training-sets";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

// RLS already restricts every training_plan_* row to the calling provider's
// own clients (see schema.ts) — the explicit provider_id check below is
// defense-in-depth on top of that, matching the pattern the rest of the
// admin actions use (e.g. assertOwnsClient in admin/clients/actions.ts), so
// a lookup that returns nothing here always means "doesn't exist or isn't
// yours" either way, the caller redirects.
async function getPlan(
  supabase: SupabaseServerClient,
  planId: string,
  providerId: string
) {
  const { data: plan } = await supabase
    .from("training_plans")
    .select("assignmentId:assignment_id")
    .eq("id", planId)
    .maybeSingle<{ assignmentId: string }>();

  if (!plan) return null;

  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", plan.assignmentId)
    .eq("provider_id", providerId)
    .maybeSingle<{ clientId: string }>();

  if (!assignment) return null;

  return { assignmentId: plan.assignmentId, clientId: assignment.clientId };
}

function revalidatePlan(clientId: string, planId: string) {
  revalidatePath(`/admin/clients/${clientId}/training-plans/${planId}`);
}

export async function updateTrainingPlanTitle(
  planId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const title = String(formData.get("title") ?? "").trim();
  if (!title) redirect(`/admin/clients/${plan.clientId}/training-plans/${planId}`);

  await supabase.from("training_plans").update({ title }).eq("id", planId);

  revalidatePlan(plan.clientId, planId);
}

// Short label ("Nohy", "Horní tělo") shown on the weekly schedule when this
// plan is the one assigned to a day (see WeeklyScheduleEditor).
export async function updateTrainingPlanFocus(
  planId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const focus = String(formData.get("focus") ?? "").trim() || null;

  await supabase.from("training_plans").update({ focus }).eq("id", planId);

  revalidatePlan(plan.clientId, planId);
  revalidatePath(`/admin/clients/${plan.clientId}`);
}

export async function deleteTrainingPlan(planId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  // A booked training's content (source_plan_id set) vs. a plán decides
  // where to land: back in the Trénink tab, on Tréninky or on Plány.
  const { data: deleted } = await supabase
    .from("training_plans")
    .select("sourcePlanId:source_plan_id")
    .eq("id", planId)
    .maybeSingle<{ sourcePlanId: string | null }>();

  await supabase.from("training_plans").delete().eq("id", planId);

  revalidatePath(`/admin/clients/${plan.clientId}`);
  revalidatePath("/client", "layout");
  redirect(
    `/admin/clients/${plan.clientId}?tab=trenink${deleted?.sourcePlanId ? "" : "&view=plany"}`
  );
}

// Shared by addTrainingExercise and createLibraryExercise: inserts one
// exercise row plus its three default (empty) séries — the trainer fills in
// reps/rest/RPE per row afterward, saves clicking "+ Přidat sérii" for the
// common case, same reasoning as the plan's own default title.
async function insertExerciseWithDefaultSets(
  supabase: SupabaseServerClient,
  dayId: string,
  assignmentId: string,
  name: string
) {
  const { count } = await supabase
    .from("training_plan_exercises")
    .select("id", { count: "exact", head: true })
    .eq("day_id", dayId);

  const { data: exercise, error } = await supabase
    .from("training_plan_exercises")
    .insert({
      day_id: dayId,
      assignment_id: assignmentId,
      name,
      sort_order: count ?? 0,
    })
    .select("id")
    .single();

  if (!error && exercise) {
    // Real starting numbers, not just the fields' own placeholder hints —
    // an empty <input type="number"> ignores its placeholder when you use
    // the native step arrows (a click from "" jumps to the browser's own
    // default, not the number shown in gray), so a genuinely blank série
    // couldn't be nudged up/down from what looked like its starting value.
    // Matches repsMode/restMode's own defaults ("single" 8 opakování,
    // "range" 1:30–2:30 odpočinku) — reps_to is seeded too even though
    // repsMode starts "single" (so it's not shown yet), for the same
    // reason: switching to "range" later shouldn't hand back an empty
    // horní hodnota with nothing but a placeholder to step from. rpe stays
    // blank, no obvious default.
    await supabase.from("training_plan_sets").insert(
      [0, 1, 2].map((sortOrder) => ({
        exercise_id: exercise.id,
        assignment_id: assignmentId,
        sort_order: sortOrder,
        reps_from: 8,
        reps_to: 8,
        rest_from_seconds: 90,
        rest_to_seconds: 150,
      }))
    );
  }
}

// Called directly (useTransition, not a <form action>) the moment "+ Přidat
// cvik" is clicked — no picking-a-name step first. Creates a real exercise
// (blank name, three default séries) right away, so the resulting
// ExerciseBlock is already the full card; that card's own ExercisePicker
// (shown in place of the name field while name is still "") is what actually
// picks the name afterward, via renameTrainingExercise below.
export async function addTrainingExercise(planId: string, dayId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await insertExerciseWithDefaultSets(supabase, dayId, plan.assignmentId, "");

  revalidatePlan(plan.clientId, planId);
}

// Called directly (useTransition) the moment a cvik is picked in
// ExerciseBlock's ExercisePicker — sets just the name, leaving notes alone
// (there's nothing to overwrite yet on a freshly-created blank exercise).
export async function renameTrainingExercise(
  planId: string,
  exerciseId: string,
  name: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const trimmed = name.trim();
  if (!trimmed) return;

  await supabase
    .from("training_plan_exercises")
    .update({ name: trimmed })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

// Adds a new cvik straight to the shared library (exercise_library — see
// schema.ts) and names the already-created blank exercise with it in the
// same step, same idea as createNutritionFood's "+ Nová potravina do
// katalogu". Called directly (useTransition, not a <form action>).
export async function createLibraryExercise(
  planId: string,
  exerciseId: string,
  name: string,
  muscleGroup: string,
  equipment: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const trimmedName = name.trim();
  if (!trimmedName || !muscleGroup || !equipment) return;

  await supabase.from("exercise_library").insert({
    name: trimmedName,
    muscle_group: muscleGroup,
    equipment,
  });

  await supabase
    .from("training_plan_exercises")
    .update({ name: trimmedName })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

export async function deleteTrainingExercise(
  planId: string,
  exerciseId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase.from("training_plan_exercises").delete().eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

// Name changes go through renameTrainingExercise instead (fired the moment
// a cvik is picked in ExercisePicker) — this form only ever saves notes now.
export async function updateTrainingExercise(
  planId: string,
  exerciseId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const notes = String(formData.get("notes") ?? "").trim() || null;

  await supabase
    .from("training_plan_exercises")
    .update({ notes })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

function parseOptionalFloat(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "").trim().replace(",", ".");
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Zápis: what was actually lifted on one série of a booked training (the
// mini-log lives per série, see trainingPlanSets in schema.ts; it used to
// sit on the cvik before migration 0069). Saved on blur from the editor's
// "Odcvičeno" row, shown only on a training's content, never on a plán.
// Also refreshes the client page and zone: the Trénink tab's "zapsáno" /
// "chybí zápis" status and the client's diary read these values.
export async function updateSetLog(planId: string, setId: string, formData: FormData) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const weightKg = parseOptionalFloat(formData.get("weightKg"));
  const reps = parseOptionalInt(formData.get("reps"));
  const rpe = String(formData.get("rpe") ?? "").trim().replace(",", ".") || null;

  await supabase
    .from("training_plan_sets")
    .update({ actual_weight_kg: weightKg, actual_reps: reps, actual_rpe: rpe })
    .eq("id", setId)
    .eq("assignment_id", plan.assignmentId);

  revalidatePlan(plan.clientId, planId);
  revalidatePath(`/admin/clients/${plan.clientId}`);
  revalidatePath("/client", "layout");
}

// Called directly (useTransition) the moment the "Opakování" mode select
// changes — every série of this exercise reads/renders reps according to
// this one setting (see SetRow), so nothing on the séries themselves needs
// to change here.
export async function updateExerciseRepsMode(
  planId: string,
  exerciseId: string,
  mode: "single" | "range" | "amrap"
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase
    .from("training_plan_exercises")
    .update({ reps_mode: mode })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

// Same as updateExerciseRepsMode, for the "Odpočinek" mode select.
export async function updateExerciseRestMode(
  planId: string,
  exerciseId: string,
  mode: "single" | "range"
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase
    .from("training_plan_exercises")
    .update({ rest_mode: mode })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

// Same as updateExerciseRepsMode/updateExerciseRestMode, for the "RPE" mode
// select.
export async function updateExerciseRpeMode(
  planId: string,
  exerciseId: string,
  mode: "single" | "range"
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase
    .from("training_plan_exercises")
    .update({ rpe_mode: mode })
    .eq("id", exerciseId);

  revalidatePlan(plan.clientId, planId);
}

// A new série starts as an exact copy of the last one (reps, rest, RPE) —
// one less field to fill in for the common case of several identical
// séries in a row; it's still just a starting point, not pinned (reps/rest/
// rpe_overridden all stay false, so an earlier série's edit still cascades
// into it same as any other non-overridden série).
export async function addTrainingSet(planId: string, exerciseId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const { data: existingSets } = await supabase
    .from("training_plan_sets")
    .select(
      `repsFrom:reps_from, repsTo:reps_to,
       restFromSeconds:rest_from_seconds, restToSeconds:rest_to_seconds,
       rpeFrom:rpe_from, rpeTo:rpe_to`
    )
    .eq("exercise_id", exerciseId)
    .order("sort_order", { ascending: true })
    .returns<
      {
        repsFrom: number | null;
        repsTo: number | null;
        restFromSeconds: number | null;
        restToSeconds: number | null;
        rpeFrom: string | null;
        rpeTo: string | null;
      }[]
    >();

  const count = existingSets?.length ?? 0;
  const lastSet = existingSets?.at(-1);

  await supabase.from("training_plan_sets").insert({
    exercise_id: exerciseId,
    assignment_id: plan.assignmentId,
    sort_order: count,
    reps_from: lastSet?.repsFrom ?? null,
    reps_to: lastSet?.repsTo ?? null,
    rest_from_seconds: lastSet?.restFromSeconds ?? null,
    rest_to_seconds: lastSet?.restToSeconds ?? null,
    rpe_from: lastSet?.rpeFrom ?? null,
    rpe_to: lastSet?.rpeTo ?? null,
  });

  revalidatePlan(plan.clientId, planId);
}

export async function deleteTrainingSet(planId: string, setId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase.from("training_plan_sets").delete().eq("id", setId);

  revalidatePlan(plan.clientId, planId);
}

function parseOptionalInt(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

// Reps/rest/RPE all live in one row's form and save together on blur (see
// SetRow) — each série is independently editable, but a field doesn't need
// its own separate action/round-trip to do that. The reps/rest fields
// themselves are the same repsFrom/repsTo/restFrom/restTo names regardless
// of the exercise's repsMode/restMode — "single" mode just never renders
// (so never submits) the second end, so this doesn't need to know the mode
// at all, only what actually came through.
//
// cascadeFromFirstWorkingSet (see SetRow's isFirstWorkingSet) gates the
// whole cascade: only editing the first WORKING série (never a warm-up)
// pre-fills reps/rest/RPE into every later, not-yet-individually-edited
// working série of the same exercise — editing série 2, 3, ... just saves
// that one série, nothing propagates from it. A warm-up is also never a
// cascade *target* (is_warmup = false below) — it's always filled in by
// hand. reps_overridden/rest_interval_overridden/rpe_overridden each "pin"
// a série once it's been individually edited, independently of one another,
// exactly the way the rest cascade originally worked (see the user's spec:
// edit série 1 → 2/3 follow; then edit série 3 by hand → it stops
// following; re-edit série 1 → only série 2 follows) — reps and RPE now get
// the same treatment.
export async function updateTrainingSet(
  planId: string,
  setId: string,
  cascadeFromFirstWorkingSet: boolean,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const repsFrom = parseOptionalInt(formData.get("repsFrom"));
  const repsTo = parseOptionalInt(formData.get("repsTo"));
  const restFromSeconds = parseMinSecInput(String(formData.get("restFrom") ?? ""));
  const restToSeconds = parseMinSecInput(String(formData.get("restTo") ?? ""));
  const rpeFrom = String(formData.get("rpeFrom") ?? "").trim() || null;
  const rpeTo = String(formData.get("rpeTo") ?? "").trim() || null;

  const { data: current } = await supabase
    .from("training_plan_sets")
    .select(
      "exerciseId:exercise_id, sortOrder:sort_order, repsFrom:reps_from, repsTo:reps_to, restFromSeconds:rest_from_seconds, restToSeconds:rest_to_seconds, rpeFrom:rpe_from, rpeTo:rpe_to"
    )
    .eq("id", setId)
    .maybeSingle<{
      exerciseId: string;
      sortOrder: number;
      repsFrom: number | null;
      repsTo: number | null;
      restFromSeconds: number | null;
      restToSeconds: number | null;
      rpeFrom: string | null;
      rpeTo: string | null;
    }>();

  const repsChanged =
    !!current && (current.repsFrom !== repsFrom || current.repsTo !== repsTo);
  const restChanged =
    !!current &&
    (current.restFromSeconds !== restFromSeconds || current.restToSeconds !== restToSeconds);
  const rpeChanged =
    !!current && (current.rpeFrom !== rpeFrom || current.rpeTo !== rpeTo);

  await supabase
    .from("training_plan_sets")
    .update({
      reps_from: repsFrom,
      reps_to: repsTo,
      rest_from_seconds: restFromSeconds,
      rest_to_seconds: restToSeconds,
      rpe_from: rpeFrom,
      rpe_to: rpeTo,
      ...(repsChanged ? { reps_overridden: true } : {}),
      ...(restChanged ? { rest_interval_overridden: true } : {}),
      ...(rpeChanged ? { rpe_overridden: true } : {}),
    })
    .eq("id", setId);

  if (cascadeFromFirstWorkingSet && current) {
    if (repsChanged) {
      await supabase
        .from("training_plan_sets")
        .update({ reps_from: repsFrom, reps_to: repsTo })
        .eq("exercise_id", current.exerciseId)
        .eq("is_warmup", false)
        .eq("reps_overridden", false)
        .gt("sort_order", current.sortOrder);
    }
    if (restChanged) {
      await supabase
        .from("training_plan_sets")
        .update({ rest_from_seconds: restFromSeconds, rest_to_seconds: restToSeconds })
        .eq("exercise_id", current.exerciseId)
        .eq("is_warmup", false)
        .eq("rest_interval_overridden", false)
        .gt("sort_order", current.sortOrder);
    }
    if (rpeChanged) {
      await supabase
        .from("training_plan_sets")
        .update({ rpe_from: rpeFrom, rpe_to: rpeTo })
        .eq("exercise_id", current.exerciseId)
        .eq("is_warmup", false)
        .eq("rpe_overridden", false)
        .gt("sort_order", current.sortOrder);
    }
  }

  revalidatePlan(plan.clientId, planId);
}

// The training screen's planned target for one série, one field at a time
// ("reps" or "rpe"), typed before the training starts. A single number
// (the screen has no range input); the same "first working série
// cascades to later, not individually edited ones" rule as
// updateTrainingSet, so typing série 1 fills the rest.
export async function updateSetTarget(
  planId: string,
  setId: string,
  field: "reps" | "rpe",
  value: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const { data: current } = await supabase
    .from("training_plan_sets")
    .select("exerciseId:exercise_id, sortOrder:sort_order, isWarmup:is_warmup")
    .eq("id", setId)
    .eq("assignment_id", plan.assignmentId)
    .maybeSingle<{ exerciseId: string; sortOrder: number; isWarmup: boolean }>();
  if (!current) return;

  const update =
    field === "reps"
      ? { reps_from: parseOptionalInt(value), reps_to: null }
      : { rpe_from: value.trim().replace(",", ".") || null, rpe_to: null };
  const overriddenColumn = field === "reps" ? "reps_overridden" : "rpe_overridden";

  await supabase
    .from("training_plan_sets")
    .update({ ...update, [overriddenColumn]: true })
    .eq("id", setId);

  // Série 1 (first working) cascades forward like in the plan editor.
  if (!current.isWarmup) {
    const { data: earlierWorking } = await supabase
      .from("training_plan_sets")
      .select("id")
      .eq("exercise_id", current.exerciseId)
      .eq("is_warmup", false)
      .lt("sort_order", current.sortOrder)
      .limit(1);
    if (!earlierWorking || earlierWorking.length === 0) {
      await supabase
        .from("training_plan_sets")
        .update(update)
        .eq("exercise_id", current.exerciseId)
        .eq("is_warmup", false)
        .eq(overriddenColumn, false)
        .gt("sort_order", current.sortOrder);
    }
  }

  revalidatePlan(plan.clientId, planId);
}

// Odpočinek is set per cvik on the training screen ("3–4 min" chip), so it
// goes onto every série of the exercise at once and un-pins them.
export async function updateExerciseRest(
  planId: string,
  exerciseId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase
    .from("training_plan_sets")
    .update({
      rest_from_seconds: parseMinSecInput(String(formData.get("restFrom") ?? "")),
      // A single value; any older range's upper end is dropped.
      rest_to_seconds: null,
      rest_interval_overridden: false,
    })
    .eq("exercise_id", exerciseId)
    .eq("assignment_id", plan.assignmentId);

  revalidatePlan(plan.clientId, planId);
}

// The client's standing poznámka for one cvik (client_exercise_notes) —
// written on any training, shown on every training with that cvik. Saved on
// blur; an emptied note is removed.
export async function saveClientExerciseNote(
  planId: string,
  exerciseName: string,
  audience: "private" | "client",
  note: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan || !exerciseName) return { ok: false as const };

  const text = note.trim();
  const { error } = text
    ? await supabase.from("client_exercise_notes").upsert(
        {
          client_id: plan.clientId,
          exercise_name: exerciseName,
          audience,
          note: text,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "client_id,exercise_name,audience" }
      )
    : await supabase
        .from("client_exercise_notes")
        .delete()
        .eq("client_id", plan.clientId)
        .eq("exercise_name", exerciseName)
        .eq("audience", audience);
  if (error) return { ok: false as const };

  revalidatePath(`/admin/clients/${plan.clientId}`, "layout");
  revalidatePath("/client", "layout");
  return { ok: true as const };
}

// Toggling a série between warm-up ("W") and working (numbered) — see
// TrainingPlanSet.isWarmup and how the UI numbers working sets.
export async function toggleTrainingSetWarmup(
  planId: string,
  setId: string,
  isWarmup: boolean
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  await supabase
    .from("training_plan_sets")
    .update({ is_warmup: isWarmup })
    .eq("id", setId);

  revalidatePlan(plan.clientId, planId);
}
