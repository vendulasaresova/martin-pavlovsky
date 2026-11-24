import { createClient } from "@/lib/supabase/server";
import { dateKeyLocal } from "@/lib/date";

export async function getAssignmentIdsWithTrainingPlan(
  assignmentIds: string[]
) {
  if (assignmentIds.length === 0) return new Set<string>();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("training_plans")
    .select("assignmentId:assignment_id")
    .in("assignment_id", assignmentIds)
    .returns<{ assignmentId: string }[]>();

  if (error) throw error;
  return new Set((data ?? []).map((row) => row.assignmentId));
}

// What the client zone's Trénink tab shows, by paid service (Martin's
// decision, 2026-10): osobní tréninky → calendar, upcoming trainings (date +
// focus only) and a diary of past ones with what was actually lifted, the
// rutiny themselves stay private; tréninkový plán → the full plans, no
// calendar. "Paid" = the assignment itself is paid (a package, the plan) or
// at least one of its sessions is (pay-per-session osobní trénink).
// RLS scopes every query here to the signed-in client's own rows.
export type TrainingAccess = {
  personalAssignmentIds: string[];
  planAssignmentIds: string[];
  // Every osobní trénink / tréninkový plán assignment, paid or not: the
  // admin may have built the rutiny under either service (e.g. under osobní
  // trénink before the plan was sold), and a client who bought the plan
  // gets to see all of them.
  allTrainingAssignmentIds: string[];
};

export async function getMyTrainingAccess(): Promise<TrainingAccess> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select("id, paidAt:paid_at, serviceType:service_types!inner ( slug )")
    .in("service_types.slug", ["osobni-trenink", "trenink-plan"])
    .returns<{ id: string; paidAt: string | null; serviceType: { slug: string } }[]>();
  if (error) throw error;

  const rows = data ?? [];
  const unpaidIds = rows.filter((row) => !row.paidAt).map((row) => row.id);
  let paidBySession = new Set<string>();
  if (unpaidIds.length > 0) {
    const { data: events, error: eventsError } = await supabase
      .from("calendar_events")
      .select("assignmentId:assignment_id")
      .in("assignment_id", unpaidIds)
      .not("paid_at", "is", null)
      .returns<{ assignmentId: string }[]>();
    if (eventsError) throw eventsError;
    paidBySession = new Set((events ?? []).map((event) => event.assignmentId));
  }

  const paid = rows.filter((row) => row.paidAt || paidBySession.has(row.id));
  return {
    personalAssignmentIds: paid
      .filter((row) => row.serviceType.slug === "osobni-trenink")
      .map((row) => row.id),
    planAssignmentIds: paid
      .filter((row) => row.serviceType.slug === "trenink-plan")
      .map((row) => row.id),
    allTrainingAssignmentIds: rows.map((row) => row.id),
  };
}

export function hasTrainingAccess(access: TrainingAccess) {
  return access.personalAssignmentIds.length > 0 || access.planAssignmentIds.length > 0;
}

export type TrainingPlanSummary = {
  id: string;
  title: string;
  notes: string | null;
  focus: string | null;
  // Null = koncept, not visible to the client yet.
  publishedAt: string | null;
};

export async function getTrainingPlansForAssignment(assignmentId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("training_plans")
    .select("id, title, notes, focus, publishedAt:published_at")
    .eq("assignment_id", assignmentId)
    // Rutiny only — an instance generated for one scheduled day (see
    // scheduleTrainingRecurrence) is a full copy of a rutina's own plan
    // row, so without this it would show up here as if it were another
    // pickable plan of its own.
    .is("source_plan_id", null)
    .order("sort_order", { ascending: true })
    .returns<TrainingPlanSummary[]>();

  if (error) throw error;
  return data ?? [];
}

// Batched variant for the client detail page, which renders every
// assignment's plan list at once — avoids one query per assignment.
export async function getTrainingPlansForAssignments(assignmentIds: string[]) {
  if (assignmentIds.length === 0) return new Map<string, TrainingPlanSummary[]>();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("training_plans")
    .select("id, title, notes, focus, publishedAt:published_at, assignmentId:assignment_id")
    .in("assignment_id", assignmentIds)
    .is("source_plan_id", null)
    .order("sort_order", { ascending: true })
    .returns<(TrainingPlanSummary & { assignmentId: string })[]>();

  if (error) throw error;

  const byAssignment = new Map<string, TrainingPlanSummary[]>();
  for (const row of data ?? []) {
    const list = byAssignment.get(row.assignmentId) ?? [];
    list.push({
      id: row.id,
      title: row.title,
      notes: row.notes,
      focus: row.focus,
      publishedAt: row.publishedAt,
    });
    byAssignment.set(row.assignmentId, list);
  }
  return byAssignment;
}

export type RepsMode = "single" | "range" | "amrap";
export type RestMode = "single" | "range";
export type RpeMode = "single" | "range";

export type TrainingPlanSet = {
  id: string;
  // No stored number — a working set's position among the OTHER working
  // sets (warm-ups skipped) is computed by setsWithWorkingNumber
  // (lib/training-sets.ts), so there's nothing to read here beyond the
  // warm-up/working distinction itself.
  isWarmup: boolean;
  // A range (each end optional on its own) — meaningful only when the
  // parent exercise's repsMode isn't "amrap" (see TrainingPlanExercise).
  repsFrom: number | null;
  repsTo: number | null;
  // A range (each end optional on its own) — editing this on one série
  // cascades forward to every later, not-yet-individually-edited série of
  // the same exercise (see restIntervalOverridden and updateTrainingSet).
  restFromSeconds: number | null;
  restToSeconds: number | null;
  restIntervalOverridden: boolean;
  // A range (each end optional on its own) — free text, not numeric (RPE
  // runs in half-points, e.g. "7.5").
  rpeFrom: string | null;
  rpeTo: string | null;
  // Mini-log — what was actually lifted on this one série, this one day
  // (see schema.ts). Only ever shown/editable on an instance
  // (TrainingPlanDetail.sourcePlanId set), never on a rutina.
  actualWeightKg: number | null;
  actualReps: number | null;
  actualNote: string | null;
  actualRpe: string | null;
};

export type TrainingPlanExercise = {
  id: string;
  name: string;
  notes: string | null;
  // How every série of this exercise is entered/shown — one setting per
  // exercise, not per série (see schema.ts).
  repsMode: RepsMode;
  restMode: RestMode;
  rpeMode: RpeMode;
  sets: TrainingPlanSet[];
};

export type TrainingPlanDay = {
  id: string;
  name: string;
  exercises: TrainingPlanExercise[];
};

export type TrainingPlanDetail = {
  id: string;
  assignmentId: string;
  // Null = koncept, not visible to the client yet (plány only).
  publishedAt: string | null;
  title: string;
  notes: string | null;
  focus: string | null;
  // Null = rutina (reusable template). Non-null = a one-off instance
  // generated for a single scheduled day (see scheduleTrainingRecurrence),
  // pointing back at the rutina it was copied from.
  sourcePlanId: string | null;
  days: TrainingPlanDay[];
};

// Four sequential queries (plan, days, exercises, sets) joined in JS rather
// than one nested select — same shape as getNutritionPlan's plan+food-items
// split, just one level deeper.
export async function getTrainingPlanDetail(
  planId: string
): Promise<TrainingPlanDetail | null> {
  const supabase = await createClient();

  const { data: plan, error: planError } = await supabase
    .from("training_plans")
    .select("id, assignmentId:assignment_id, publishedAt:published_at, title, notes, focus, sourcePlanId:source_plan_id")
    .eq("id", planId)
    .maybeSingle()
    .returns<{
      id: string;
      assignmentId: string;
      publishedAt: string | null;
      title: string;
      notes: string | null;
      focus: string | null;
      sourcePlanId: string | null;
    } | null>();

  if (planError) throw planError;
  if (!plan) return null;

  // Exercises live under a day (training_plan_exercises.day_id is
  // required), but the admin/client UIs no longer surface "days" as their
  // own concept — one plan variant ("Trénink 1 – Nohy") is what used to be
  // a day, so every plan effectively needs exactly one. That single day is
  // guaranteed to exist by createTrainingPlan (provider-only) at plan
  // creation time — not auto-created here, since this query also runs for
  // the client-facing view, which has no insert grant on
  // training_plan_days.
  const { data: dayRows, error: daysError } = await supabase
    .from("training_plan_days")
    .select("id, name")
    .eq("plan_id", planId)
    .order("sort_order", { ascending: true })
    .returns<{ id: string; name: string }[]>();

  if (daysError) throw daysError;

  const dayIds = (dayRows ?? []).map((d) => d.id);

  const { data: exerciseRows, error: exercisesError } = dayIds.length
    ? await supabase
        .from("training_plan_exercises")
        .select(
          "id, dayId:day_id, name, notes, repsMode:reps_mode, restMode:rest_mode, rpeMode:rpe_mode"
        )
        .in("day_id", dayIds)
        .order("sort_order", { ascending: true })
        .returns<
          {
            id: string;
            dayId: string;
            name: string;
            notes: string | null;
            repsMode: RepsMode;
            restMode: RestMode;
            rpeMode: RpeMode;
          }[]
        >()
    : { data: [], error: null };

  if (exercisesError) throw exercisesError;

  const exerciseIds = (exerciseRows ?? []).map((e) => e.id);

  const { data: setRows, error: setsError } = exerciseIds.length
    ? await supabase
        .from("training_plan_sets")
        .select(
          `id, exerciseId:exercise_id, isWarmup:is_warmup, repsFrom:reps_from, repsTo:reps_to,
           restFromSeconds:rest_from_seconds, restToSeconds:rest_to_seconds, restIntervalOverridden:rest_interval_overridden,
           rpeFrom:rpe_from, rpeTo:rpe_to,
           actualWeightKg:actual_weight_kg, actualReps:actual_reps, actualNote:actual_note,
           actualRpe:actual_rpe`
        )
        .in("exercise_id", exerciseIds)
        .order("sort_order", { ascending: true })
        .returns<
          {
            id: string;
            exerciseId: string;
            isWarmup: boolean;
            repsFrom: number | null;
            repsTo: number | null;
            restFromSeconds: number | null;
            restToSeconds: number | null;
            restIntervalOverridden: boolean;
            rpeFrom: string | null;
            rpeTo: string | null;
            actualWeightKg: number | null;
            actualReps: number | null;
            actualNote: string | null;
            actualRpe: string | null;
          }[]
        >()
    : { data: [], error: null };

  if (setsError) throw setsError;

  const setsByExercise = new Map<string, TrainingPlanSet[]>();
  for (const set of setRows ?? []) {
    const list = setsByExercise.get(set.exerciseId) ?? [];
    list.push({
      id: set.id,
      isWarmup: set.isWarmup,
      repsFrom: set.repsFrom,
      repsTo: set.repsTo,
      restFromSeconds: set.restFromSeconds,
      restToSeconds: set.restToSeconds,
      restIntervalOverridden: set.restIntervalOverridden,
      rpeFrom: set.rpeFrom,
      rpeTo: set.rpeTo,
      actualWeightKg: set.actualWeightKg,
      actualReps: set.actualReps,
      actualNote: set.actualNote,
      actualRpe: set.actualRpe,
    });
    setsByExercise.set(set.exerciseId, list);
  }

  const exercisesByDay = new Map<string, TrainingPlanExercise[]>();
  for (const exercise of exerciseRows ?? []) {
    const list = exercisesByDay.get(exercise.dayId) ?? [];
    list.push({
      id: exercise.id,
      name: exercise.name,
      notes: exercise.notes,
      repsMode: exercise.repsMode,
      restMode: exercise.restMode,
      rpeMode: exercise.rpeMode,
      sets: setsByExercise.get(exercise.id) ?? [],
    });
    exercisesByDay.set(exercise.dayId, list);
  }

  const days: TrainingPlanDay[] = (dayRows ?? []).map((day) => ({
    id: day.id,
    name: day.name,
    exercises: exercisesByDay.get(day.id) ?? [],
  }));

  return {
    id: plan.id,
    assignmentId: plan.assignmentId,
    publishedAt: plan.publishedAt,
    title: plan.title,
    notes: plan.notes,
    focus: plan.focus,
    sourcePlanId: plan.sourcePlanId,
    days,
  };
}

// The client's training diary: for each past scheduled day's instance
// plan, its exercises with what was actually lifted (the admin fills that
// in, see the mini-log on trainingPlanSets). Three batched queries for all
// the plans at once instead of getTrainingPlanDetail per day.
export type TrainingLogSet = {
  isWarmup: boolean;
  actualWeightKg: number | null;
  actualReps: number | null;
  actualNote: string | null;
  actualRpe: string | null;
};
export type TrainingLogExercise = { name: string; sets: TrainingLogSet[] };

export async function getTrainingLogForPlans(
  planIds: string[]
): Promise<Map<string, TrainingLogExercise[]>> {
  const byPlan = new Map<string, TrainingLogExercise[]>();
  if (planIds.length === 0) return byPlan;
  const supabase = await createClient();

  const { data: days, error: daysError } = await supabase
    .from("training_plan_days")
    .select("id, planId:plan_id, sortOrder:sort_order")
    .in("plan_id", planIds)
    .returns<{ id: string; planId: string; sortOrder: number }[]>();
  if (daysError) throw daysError;
  if (!days || days.length === 0) return byPlan;

  const { data: exercises, error: exercisesError } = await supabase
    .from("training_plan_exercises")
    .select("id, dayId:day_id, name, sortOrder:sort_order")
    .in("day_id", days.map((day) => day.id))
    .returns<{ id: string; dayId: string; name: string; sortOrder: number }[]>();
  if (exercisesError) throw exercisesError;
  if (!exercises || exercises.length === 0) return byPlan;

  const { data: sets, error: setsError } = await supabase
    .from("training_plan_sets")
    .select(
      `exerciseId:exercise_id, isWarmup:is_warmup, sortOrder:sort_order,
       actualWeightKg:actual_weight_kg, actualReps:actual_reps, actualNote:actual_note,
           actualRpe:actual_rpe`
    )
    .in("exercise_id", exercises.map((exercise) => exercise.id))
    .returns<({ exerciseId: string; sortOrder: number } & TrainingLogSet)[]>();
  if (setsError) throw setsError;

  const dayById = new Map(days.map((day) => [day.id, day]));
  const setsByExercise = new Map<string, TrainingLogSet[]>();
  for (const set of [...(sets ?? [])].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const list = setsByExercise.get(set.exerciseId) ?? [];
    list.push({
      isWarmup: set.isWarmup,
      actualWeightKg: set.actualWeightKg,
      actualReps: set.actualReps,
      actualNote: set.actualNote,
      actualRpe: set.actualRpe,
    });
    setsByExercise.set(set.exerciseId, list);
  }

  const ordered = [...exercises].sort((a, b) => {
    const dayA = dayById.get(a.dayId)?.sortOrder ?? 0;
    const dayB = dayById.get(b.dayId)?.sortOrder ?? 0;
    return dayA - dayB || a.sortOrder - b.sortOrder;
  });
  for (const exercise of ordered) {
    const planId = dayById.get(exercise.dayId)?.planId;
    if (!planId) continue;
    const list = byPlan.get(planId) ?? [];
    list.push({ name: exercise.name, sets: setsByExercise.get(exercise.id) ?? [] });
    byPlan.set(planId, list);
  }
  return byPlan;
}

// Which of these trainings already have logged sets (any série with an
// actual weight or reps) — the admin's "zapsáno" vs. "chybí zápis" status
// on past trainings in the Trénink tab.
export async function getLoggedTrainingPlanIds(planIds: string[]): Promise<Set<string>> {
  if (planIds.length === 0) return new Set();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("training_plan_sets")
    .select("exercise:training_plan_exercises!inner ( day:training_plan_days!inner ( planId:plan_id ) )")
    .in("exercise.day.plan_id", planIds)
    .or("actual_weight_kg.not.is.null,actual_reps.not.is.null,actual_rpe.not.is.null")
    .returns<{ exercise: { day: { planId: string } } }[]>();
  if (error) throw error;

  return new Set((data ?? []).map((row) => row.exercise.day.planId));
}

// The booked training a content copy belongs to (calendar_events.
// training_plan_id), if any — the training screen plans before its start
// time and logs from it on.
export async function getTrainingEventForPlan(planId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .select("startsAt:starts_at")
    .eq("training_plan_id", planId)
    .maybeSingle<{ startsAt: string }>();
  if (error) throw error;
  if (!data) return null;
  const startsAt = new Date(data.startsAt);
  // From its start time on the training is being logged, not planned.
  return { startsAt, started: startsAt.getTime() <= Date.now() };
}

// For the Zápis view's grey suggestions: per exercise name, the logged
// séries of the most recent earlier training of this client that has that
// cvik logged, in série order — so série 2 suggests what série 2 lifted
// last time. Same name-based matching as getLastLoggedExercisePerformance.
export type PreviousExerciseSets = {
  date: string;
  sets: { isWarmup: boolean; weightKg: number | null; reps: number | null }[];
};

export async function getPreviousSetsByExercise(
  clientId: string,
  exerciseNames: string[],
  before: Date,
  excludePlanId: string
): Promise<Map<string, PreviousExerciseSets>> {
  const result = new Map<string, PreviousExerciseSets>();
  if (exerciseNames.length === 0) return result;
  const supabase = await createClient();

  const { data: events, error: eventsError } = await supabase
    .from("calendar_events")
    .select("startsAt:starts_at, trainingPlanId:training_plan_id")
    .eq("client_id", clientId)
    .not("training_plan_id", "is", null)
    .neq("training_plan_id", excludePlanId)
    .neq("status", "cancelled")
    .lt("starts_at", before.toISOString())
    .order("starts_at", { ascending: false })
    .returns<{ startsAt: string; trainingPlanId: string }[]>();
  if (eventsError) throw eventsError;
  if (!events || events.length === 0) return result;

  const planIds = events.map((event) => event.trainingPlanId);
  const { data: days, error: daysError } = await supabase
    .from("training_plan_days")
    .select("id, planId:plan_id")
    .in("plan_id", planIds)
    .returns<{ id: string; planId: string }[]>();
  if (daysError) throw daysError;
  if (!days || days.length === 0) return result;

  const { data: exercises, error: exercisesError } = await supabase
    .from("training_plan_exercises")
    .select("id, dayId:day_id, name")
    .in("day_id", days.map((day) => day.id))
    .in("name", exerciseNames)
    .returns<{ id: string; dayId: string; name: string }[]>();
  if (exercisesError) throw exercisesError;
  if (!exercises || exercises.length === 0) return result;

  const { data: sets, error: setsError } = await supabase
    .from("training_plan_sets")
    .select(
      "exerciseId:exercise_id, isWarmup:is_warmup, weightKg:actual_weight_kg, reps:actual_reps, sortOrder:sort_order"
    )
    .in("exercise_id", exercises.map((exercise) => exercise.id))
    .order("sort_order", { ascending: true })
    .returns<
      { exerciseId: string; isWarmup: boolean; weightKg: number | null; reps: number | null; sortOrder: number }[]
    >();
  if (setsError) throw setsError;

  const planByDay = new Map(days.map((day) => [day.id, day.planId]));
  const setsByExercise = new Map<string, PreviousExerciseSets["sets"]>();
  for (const set of sets ?? []) {
    const list = setsByExercise.get(set.exerciseId) ?? [];
    list.push({ isWarmup: set.isWarmup, weightKg: set.weightKg, reps: set.reps });
    setsByExercise.set(set.exerciseId, list);
  }

  // Newest training first; the first one with this cvik actually logged wins.
  for (const event of events) {
    for (const exercise of exercises) {
      if (result.has(exercise.name)) continue;
      if (planByDay.get(exercise.dayId) !== event.trainingPlanId) continue;
      const exerciseSets = setsByExercise.get(exercise.id) ?? [];
      if (!exerciseSets.some((set) => set.weightKg !== null || set.reps !== null)) continue;
      result.set(exercise.name, {
        date: dateKeyLocal(new Date(event.startsAt)),
        sets: exerciseSets,
      });
    }
  }
  return result;
}

// The client's standing poznámky per cvik (client_exercise_notes), keyed by
// cvik name — the same notes on every training with that cvik: the
// trainer's private one and the vzkaz for the client. RLS only ever returns
// vzkazy to the client themselves, so a client-zone caller gets an empty
// `private`.
export type ExerciseNotes = {
  private: Record<string, string>;
  client: Record<string, string>;
};

export async function getClientExerciseNotes(clientId: string): Promise<ExerciseNotes> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_exercise_notes")
    .select("exerciseName:exercise_name, audience, note")
    .eq("client_id", clientId)
    .returns<{ exerciseName: string; audience: "private" | "client"; note: string }[]>();
  if (error) throw error;
  const notes: ExerciseNotes = { private: {}, client: {} };
  for (const row of data ?? []) notes[row.audience][row.exerciseName] = row.note;
  return notes;
}

export type LastExercisePerformance = {
  date: string;
  weightKg: number;
  reps: number | null;
  note: string | null;
};

// "Co jsme na tomhle cviku dělali naposledy" — looked up by name (cviky
// aren't FK'd to exercise_library, just copy its name, see
// ExercisePicker in training-plan-days-editor.tsx), across every past
// instance this client has ever had, not just the current one. Batched
// for a whole plan's worth of cviky at once (one call per opened instance,
// not one per cvik) — same "sequential queries joined in JS" shape as
// getTrainingPlanDetail, just one hop further (booked training → plan →
// day → exercise).
export async function getLastLoggedExercisePerformance(
  clientId: string,
  exerciseNames: string[]
): Promise<Map<string, LastExercisePerformance>> {
  if (exerciseNames.length === 0) return new Map();
  const supabase = await createClient();

  // Past booked trainings with content (calendar_events.training_plan_id).
  // Each booking gets its own copy of the content, so this is 1:1.
  const { data: eventRows, error: eventsError } = await supabase
    .from("calendar_events")
    .select("startsAt:starts_at, trainingPlanId:training_plan_id")
    .eq("client_id", clientId)
    .not("training_plan_id", "is", null)
    .neq("status", "cancelled")
    .lte("starts_at", new Date().toISOString())
    .returns<{ startsAt: string; trainingPlanId: string }[]>();

  if (eventsError) throw eventsError;
  if (!eventRows || eventRows.length === 0) return new Map();

  const dateByPlanId = new Map(
    eventRows.map((row) => [row.trainingPlanId, dateKeyLocal(new Date(row.startsAt))])
  );
  const planIds = [...dateByPlanId.keys()];

  const { data: dayRows, error: daysError } = await supabase
    .from("training_plan_days")
    .select("id, planId:plan_id")
    .in("plan_id", planIds)
    .returns<{ id: string; planId: string }[]>();

  if (daysError) throw daysError;
  if (!dayRows || dayRows.length === 0) return new Map();

  const planIdByDayId = new Map(dayRows.map((day) => [day.id, day.planId]));
  const dayIds = [...planIdByDayId.keys()];

  const { data: exerciseRows, error: exercisesError } = await supabase
    .from("training_plan_exercises")
    .select("id, dayId:day_id, name")
    .in("day_id", dayIds)
    .in("name", exerciseNames)
    .returns<{ id: string; dayId: string; name: string }[]>();

  if (exercisesError) throw exercisesError;
  if (!exerciseRows || exerciseRows.length === 0) return new Map();

  const exerciseById = new Map(exerciseRows.map((exercise) => [exercise.id, exercise]));

  // The mini-log (actualWeightKg/actualReps/actualNote) lives on each
  // série, not the cvik itself (see trainingPlanSets in schema.ts) — a
  // cvik instance can have several logged sets, but "naposledy" just needs
  // one representative number per instance, so this takes whichever sorts
  // first (sort_order) and lets the date-based dedup below keep only the
  // most recent instance per exercise name.
  const { data: setRows, error: setsError } = await supabase
    .from("training_plan_sets")
    .select(
      "exerciseId:exercise_id, actualWeightKg:actual_weight_kg, actualReps:actual_reps, actualNote:actual_note"
    )
    .in("exercise_id", [...exerciseById.keys()])
    .not("actual_weight_kg", "is", null)
    .order("sort_order", { ascending: true })
    .returns<
      {
        exerciseId: string;
        actualWeightKg: number;
        actualReps: number | null;
        actualNote: string | null;
      }[]
    >();

  if (setsError) throw setsError;

  const lastByName = new Map<string, LastExercisePerformance>();
  for (const set of setRows ?? []) {
    const exercise = exerciseById.get(set.exerciseId);
    if (!exercise) continue;
    const planId = planIdByDayId.get(exercise.dayId);
    const date = planId ? dateByPlanId.get(planId) : undefined;
    if (!date) continue;

    const existing = lastByName.get(exercise.name);
    if (existing && existing.date >= date) continue;

    lastByName.set(exercise.name, {
      date,
      weightKg: set.actualWeightKg,
      reps: set.actualReps,
      note: set.actualNote,
    });
  }
  return lastByName;
}
