import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

// Full, independent copy of a rutina's plan → days → exercises → sets, all
// under the same assignment — used by scheduleTrainingRecurrence to give
// every generated day its own plan row (sourcePlanId pointing back at the
// rutina), so editing one day's exercises later (src/app/admin/clients/
// [id]/training-plans/[planId]) never touches the rutina or any other
// day's copy. Sequential inserts + old→new id maps, since each level's
// foreign key needs the *new* parent id, not the source's.
export async function duplicateTrainingPlan(
  supabase: SupabaseServerClient,
  sourcePlanId: string,
  assignmentId: string
): Promise<string> {
  const { data: sourcePlan, error: planError } = await supabase
    .from("training_plans")
    .select("title, focus")
    .eq("id", sourcePlanId)
    .single<{ title: string; focus: string | null }>();
  if (planError) throw planError;

  const { data: newPlan, error: insertPlanError } = await supabase
    .from("training_plans")
    .insert({
      assignment_id: assignmentId,
      title: sourcePlan.title,
      focus: sourcePlan.focus,
      source_plan_id: sourcePlanId,
      // A booked training's content, never a koncept (see trainingPlans.publishedAt).
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single<{ id: string }>();
  if (insertPlanError) throw insertPlanError;

  const { data: days, error: daysError } = await supabase
    .from("training_plan_days")
    .select("id, name, sort_order")
    .eq("plan_id", sourcePlanId)
    .order("sort_order", { ascending: true })
    .returns<{ id: string; name: string; sort_order: number }[]>();
  if (daysError) throw daysError;

  const dayIdMap = new Map<string, string>();
  for (const day of days ?? []) {
    const { data: newDay, error } = await supabase
      .from("training_plan_days")
      .insert({
        plan_id: newPlan.id,
        assignment_id: assignmentId,
        name: day.name,
        sort_order: day.sort_order,
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;
    dayIdMap.set(day.id, newDay.id);
  }

  const sourceDayIds = [...dayIdMap.keys()];
  const { data: exercises, error: exercisesError } = sourceDayIds.length
    ? await supabase
        .from("training_plan_exercises")
        .select("id, day_id, name, notes, reps_mode, rest_mode, rpe_mode, sort_order")
        .in("day_id", sourceDayIds)
        .order("sort_order", { ascending: true })
        .returns<
          {
            id: string;
            day_id: string;
            name: string;
            notes: string | null;
            reps_mode: string;
            rest_mode: string;
            rpe_mode: string;
            sort_order: number;
          }[]
        >()
    : { data: [], error: null };
  if (exercisesError) throw exercisesError;

  const exerciseIdMap = new Map<string, string>();
  for (const exercise of exercises ?? []) {
    const { data: newExercise, error } = await supabase
      .from("training_plan_exercises")
      .insert({
        day_id: dayIdMap.get(exercise.day_id)!,
        assignment_id: assignmentId,
        name: exercise.name,
        notes: exercise.notes,
        reps_mode: exercise.reps_mode,
        rest_mode: exercise.rest_mode,
        rpe_mode: exercise.rpe_mode,
        sort_order: exercise.sort_order,
      })
      .select("id")
      .single<{ id: string }>();
    if (error) throw error;
    exerciseIdMap.set(exercise.id, newExercise.id);
  }

  const sourceExerciseIds = [...exerciseIdMap.keys()];
  const { data: sets, error: setsError } = sourceExerciseIds.length
    ? await supabase
        .from("training_plan_sets")
        .select(
          `exercise_id, is_warmup, reps_from, reps_to, reps_overridden,
           rest_from_seconds, rest_to_seconds, rest_interval_overridden,
           rpe_from, rpe_to, rpe_overridden, sort_order`
        )
        .in("exercise_id", sourceExerciseIds)
        .order("sort_order", { ascending: true })
        .returns<
          {
            exercise_id: string;
            is_warmup: boolean;
            reps_from: number | null;
            reps_to: number | null;
            reps_overridden: boolean;
            rest_from_seconds: number | null;
            rest_to_seconds: number | null;
            rest_interval_overridden: boolean;
            rpe_from: string | null;
            rpe_to: string | null;
            rpe_overridden: boolean;
            sort_order: number;
          }[]
        >()
    : { data: [], error: null };
  if (setsError) throw setsError;

  if (sets && sets.length > 0) {
    const { error } = await supabase.from("training_plan_sets").insert(
      sets.map((set) => ({
        exercise_id: exerciseIdMap.get(set.exercise_id)!,
        assignment_id: assignmentId,
        is_warmup: set.is_warmup,
        reps_from: set.reps_from,
        reps_to: set.reps_to,
        reps_overridden: set.reps_overridden,
        rest_from_seconds: set.rest_from_seconds,
        rest_to_seconds: set.rest_to_seconds,
        rest_interval_overridden: set.rest_interval_overridden,
        rpe_from: set.rpe_from,
        rpe_to: set.rpe_to,
        rpe_overridden: set.rpe_overridden,
        sort_order: set.sort_order,
      }))
    );
    if (error) throw error;
  }

  return newPlan.id;
}
