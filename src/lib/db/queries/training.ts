import { createClient } from "@/lib/supabase/server";
import { todayDateString } from "@/lib/date";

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
};

export async function getTrainingPlansForAssignment(assignmentId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("training_plans")
    .select("id, title, notes, focus")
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
    .select("id, title, notes, focus, assignmentId:assignment_id")
    .in("assignment_id", assignmentIds)
    .is("source_plan_id", null)
    .order("sort_order", { ascending: true })
    .returns<(TrainingPlanSummary & { assignmentId: string })[]>();

  if (error) throw error;

  const byAssignment = new Map<string, TrainingPlanSummary[]>();
  for (const row of data ?? []) {
    const list = byAssignment.get(row.assignmentId) ?? [];
    list.push({ id: row.id, title: row.title, notes: row.notes, focus: row.focus });
    byAssignment.set(row.assignmentId, list);
  }
  return byAssignment;
}

// Every training plan across every one of a client's assignments — the
// "which plan variant applies today" picker for the weekly schedule
// (client can have several plans per assignment, e.g. gym/home/travel
// variants, see getTrainingPlanDetail's callers). Same two-step
// assignment-ids-then-rows shape as getPaymentsForProvider
// (lib/db/queries/payments.ts) rather than a single embedded-filter query.
export async function getTrainingPlansForClient(clientId: string) {
  const supabase = await createClient();

  const { data: assignmentRows, error: assignmentError } = await supabase
    .from("client_service_assignments")
    .select("id")
    .eq("client_id", clientId)
    .returns<{ id: string }[]>();

  if (assignmentError) throw assignmentError;
  const assignmentIds = (assignmentRows ?? []).map((a) => a.id);
  if (assignmentIds.length === 0) return [];

  const { data, error } = await supabase
    .from("training_plans")
    .select("id, title, notes, focus")
    .in("assignment_id", assignmentIds)
    .is("source_plan_id", null)
    .order("sort_order", { ascending: true })
    .returns<TrainingPlanSummary[]>();

  if (error) throw error;
  return data ?? [];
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
    .select("id, assignmentId:assignment_id, title, notes, focus, sourcePlanId:source_plan_id")
    .eq("id", planId)
    .maybeSingle()
    .returns<{
      id: string;
      assignmentId: string;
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
           actualWeightKg:actual_weight_kg, actualReps:actual_reps, actualNote:actual_note`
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
    title: plan.title,
    notes: plan.notes,
    focus: plan.focus,
    sourcePlanId: plan.sourcePlanId,
    days,
  };
}

export type TrainingScheduleEntry = {
  date: string;
  trainingPlanId: string | null;
  planTitle: string | null;
  planFocus: string | null;
  timeOfDay: "rano" | "odpoledne" | "vecer" | null;
  note: string | null;
};

// Keyed by date so callers can look up `byDate.get(day)` per cell of a
// week strip without re-scanning an array — used by both the admin
// WeeklyScheduleEditor and the client TrainingWeekStrip (same shared-query
// pattern as getClientMeasurements: one function, RLS scopes it correctly
// for whichever role calls it with whichever clientId).
export async function getClientTrainingScheduleForWeek(
  clientId: string,
  days: string[]
): Promise<Map<string, TrainingScheduleEntry>> {
  if (days.length === 0) return new Map();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_training_schedule")
    .select(
      `date, trainingPlanId:training_plan_id, timeOfDay:time_of_day, note,
       plan:training_plans ( title, focus )`
    )
    .eq("client_id", clientId)
    .in("date", days)
    .returns<
      {
        date: string;
        trainingPlanId: string | null;
        timeOfDay: "rano" | "odpoledne" | "vecer" | null;
        note: string | null;
        plan: { title: string; focus: string | null } | null;
      }[]
    >();

  if (error) throw error;

  const byDate = new Map<string, TrainingScheduleEntry>();
  for (const row of data ?? []) {
    byDate.set(row.date, {
      date: row.date,
      trainingPlanId: row.trainingPlanId,
      planTitle: row.plan?.title ?? null,
      planFocus: row.plan?.focus ?? null,
      timeOfDay: row.timeOfDay,
      note: row.note,
    });
  }
  return byDate;
}

// Every scheduled day the client has (or ever had), not just the current
// week — the admin client page splits this into "Budoucí tréninky" /
// "Absolvované tréninky" by comparing each date against today (see
// ClientTrainingScheduleSections), the same "upcoming vs. past" split as
// ClientMeetingsPanel uses for setkání.
export async function getClientTrainingScheduleEntries(
  clientId: string
): Promise<TrainingScheduleEntry[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_training_schedule")
    .select(
      `date, trainingPlanId:training_plan_id, timeOfDay:time_of_day, note,
       plan:training_plans ( title, focus )`
    )
    .eq("client_id", clientId)
    .order("date", { ascending: true })
    .returns<
      {
        date: string;
        trainingPlanId: string | null;
        timeOfDay: "rano" | "odpoledne" | "vecer" | null;
        note: string | null;
        plan: { title: string; focus: string | null } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? []).map((row) => ({
    date: row.date,
    trainingPlanId: row.trainingPlanId,
    planTitle: row.plan?.title ?? null,
    planFocus: row.plan?.focus ?? null,
    timeOfDay: row.timeOfDay,
    note: row.note,
  }));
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
       actualWeightKg:actual_weight_kg, actualReps:actual_reps, actualNote:actual_note`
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
// getTrainingPlanDetail, just one hop further (schedule → plan → day →
// exercise).
export async function getLastLoggedExercisePerformance(
  clientId: string,
  exerciseNames: string[]
): Promise<Map<string, LastExercisePerformance>> {
  if (exerciseNames.length === 0) return new Map();
  const supabase = await createClient();

  const { data: scheduleRows, error: scheduleError } = await supabase
    .from("client_training_schedule")
    .select("date, trainingPlanId:training_plan_id")
    .eq("client_id", clientId)
    .not("training_plan_id", "is", null)
    .lte("date", todayDateString())
    .returns<{ date: string; trainingPlanId: string }[]>();

  if (scheduleError) throw scheduleError;
  if (!scheduleRows || scheduleRows.length === 0) return new Map();

  // A plan is generated fresh per scheduled day (scheduleTrainingRecurrence),
  // so this is 1:1 in practice — dateByPlanId just needs *a* date per plan,
  // not a most-recent-of-several.
  const dateByPlanId = new Map(scheduleRows.map((row) => [row.trainingPlanId, row.date]));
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
