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

  await supabase.from("training_plans").delete().eq("id", planId);

  revalidatePath(`/admin/clients/${plan.clientId}`);
  redirect(`/admin/clients/${plan.clientId}`);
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
    await supabase.from("training_plan_sets").insert(
      [0, 1, 2].map((sortOrder) => ({
        exercise_id: exercise.id,
        assignment_id: assignmentId,
        sort_order: sortOrder,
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

// No fields to fill in up front — a new série starts empty (sort_order
// puts it last) and every field is edited in place afterward, same as
// the three séries addTrainingExercise creates by default.
export async function addTrainingSet(planId: string, exerciseId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const { data: existingSets } = await supabase
    .from("training_plan_sets")
    .select("restFromSeconds:rest_from_seconds, restToSeconds:rest_to_seconds")
    .eq("exercise_id", exerciseId)
    .order("sort_order", { ascending: true })
    .returns<{ restFromSeconds: number | null; restToSeconds: number | null }[]>();

  const count = existingSets?.length ?? 0;
  // New série starts with the same rest range as the last one — one less
  // field to fill in for the common case of several identical séries in a
  // row; it's still just a starting point, not pinned (rest_interval_overridden
  // stays false, so an earlier série's edit will still cascade into it).
  const lastSet = existingSets?.at(-1);

  await supabase.from("training_plan_sets").insert({
    exercise_id: exerciseId,
    assignment_id: plan.assignmentId,
    sort_order: count,
    rest_from_seconds: lastSet?.restFromSeconds ?? null,
    rest_to_seconds: lastSet?.restToSeconds ?? null,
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

// Reps/rest/RPE all live in one row's form and save together on blur (see
// SetRow) — each série is independently editable, but a field doesn't need
// its own separate action/round-trip to do that.
export async function updateTrainingSet(
  planId: string,
  setId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const plan = await getPlan(supabase, planId, provider.id);
  if (!plan) redirect("/admin/clients");

  const targetReps = String(formData.get("targetReps") ?? "").trim() || null;
  const restFromSeconds = parseMinSecInput(String(formData.get("restFrom") ?? ""));
  const restToSeconds = parseMinSecInput(String(formData.get("restTo") ?? ""));
  const rpe = String(formData.get("rpe") ?? "").trim() || null;

  const { data: current } = await supabase
    .from("training_plan_sets")
    .select(
      "exerciseId:exercise_id, sortOrder:sort_order, restFromSeconds:rest_from_seconds, restToSeconds:rest_to_seconds"
    )
    .eq("id", setId)
    .maybeSingle<{
      exerciseId: string;
      sortOrder: number;
      restFromSeconds: number | null;
      restToSeconds: number | null;
    }>();

  const restChanged =
    !!current &&
    (current.restFromSeconds !== restFromSeconds || current.restToSeconds !== restToSeconds);

  await supabase
    .from("training_plan_sets")
    .update({
      target_reps: targetReps,
      rest_from_seconds: restFromSeconds,
      rest_to_seconds: restToSeconds,
      rpe,
      ...(restChanged ? { rest_interval_overridden: true } : {}),
    })
    .eq("id", setId);

  // Cascade the new rest range forward to every later série of the same
  // exercise that hasn't had its own rest edited yet — an individually
  // edited (rest_interval_overridden) série is "pinned" and keeps its own
  // value, exactly like the earlier ones that already followed a previous
  // cascade (see the user's spec: edit série 1 → 2/3 follow; then edit série
  // 3 by hand → it stops following; re-edit série 1 → only série 2 follows).
  if (restChanged && current) {
    await supabase
      .from("training_plan_sets")
      .update({ rest_from_seconds: restFromSeconds, rest_to_seconds: restToSeconds })
      .eq("exercise_id", current.exerciseId)
      .eq("rest_interval_overridden", false)
      .gt("sort_order", current.sortOrder);
  }

  revalidatePlan(plan.clientId, planId);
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
