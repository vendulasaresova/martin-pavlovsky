import { createClient } from "@/lib/supabase/server";

export type ClientAnamnesis = {
  id: string;
  clientId: string;
  birthDate: string | null;
  sex: string | null;
  heightCm: number | null;
  currentWeightKg: number | null;
  waistCm: number | null;
  hipCm: number | null;
  primaryGoal: string | null;
  targetWeightKg: number | null;
  secondaryGoals: string[];
  healthIssues: string[];
  healthIssuesOther: string | null;
  medications: string | null;
  supplements: string | null;
  supplementsMonthlyCostCzk: number | null;
  familyHistoryExists: string | null;
  familyHistoryTypes: string[];
  familyHistoryDetail: string | null;
  allergies: string | null;
  intolerances: string | null;
  dietDirection: string | null;
  dietDirectionOther: string | null;
  pastDiets: string | null;
  pastDietsExperience: string | null;
  workType: string | null;
  shiftWork: string | null;
  sleepTime: string | null;
  wakeTime: string | null;
  sleepQuality: string | null;
  exerciseFrequency: string | null;
  sports: string | null;
  trainingFrequencyPerWeek: number | null;
  mealRegularity: string | null;
  mealTypesPerDay: string[];
  whereEats: string | null;
  eatingOutFrequency: string | null;
  breakfastDescription: string | null;
  morningSnackDescription: string | null;
  lunchDescription: string | null;
  afternoonSnackDescription: string | null;
  dinnerDescription: string | null;
  secondDinnerDescription: string | null;
  desiredMealTypes: string[];
  unwantedFoods: string | null;
  fluidIntakeLiters: number | null;
  coffeeType: string | null;
  coffeeCupsPerDay: number | null;
  alcoholFrequency: string | null;
  smoking: string | null;
  whyNow: string | null;
  commitmentLevel: string | null;
  foundVia: string | null;
  additionalNotes: string | null;
  adminNotes: string | null;
  submittedByClientAt: string | null;
};

const COLUMNS = `id, clientId:client_id,
  birthDate:birth_date, sex, heightCm:height_cm,
  currentWeightKg:current_weight_kg, waistCm:waist_cm, hipCm:hip_cm,
  primaryGoal:primary_goal, targetWeightKg:target_weight_kg, secondaryGoals:secondary_goals,
  healthIssues:health_issues, healthIssuesOther:health_issues_other,
  medications, supplements, supplementsMonthlyCostCzk:supplements_monthly_cost_czk,
  familyHistoryExists:family_history_exists, familyHistoryTypes:family_history_types,
  familyHistoryDetail:family_history_detail,
  allergies, intolerances, dietDirection:diet_direction, dietDirectionOther:diet_direction_other,
  pastDiets:past_diets, pastDietsExperience:past_diets_experience,
  workType:work_type, shiftWork:shift_work, sleepTime:sleep_time, wakeTime:wake_time,
  sleepQuality:sleep_quality, exerciseFrequency:exercise_frequency, sports,
  trainingFrequencyPerWeek:training_frequency_per_week,
  mealRegularity:meal_regularity, mealTypesPerDay:meal_types_per_day,
  whereEats:where_eats, eatingOutFrequency:eating_out_frequency,
  breakfastDescription:breakfast_description, morningSnackDescription:morning_snack_description,
  lunchDescription:lunch_description, afternoonSnackDescription:afternoon_snack_description,
  dinnerDescription:dinner_description, secondDinnerDescription:second_dinner_description,
  desiredMealTypes:desired_meal_types,
  unwantedFoods:unwanted_foods,
  fluidIntakeLiters:fluid_intake_liters, coffeeType:coffee_type, coffeeCupsPerDay:coffee_cups_per_day,
  alcoholFrequency:alcohol_frequency, smoking,
  whyNow:why_now, commitmentLevel:commitment_level, foundVia:found_via, additionalNotes:additional_notes,
  adminNotes:admin_notes, submittedByClientAt:submitted_by_client_at`;

// Admin-only — includes adminNotes, which must never be exposed to the
// client zone (see schema.ts comment on clientAnamnesis).
export async function getClientAnamnesis(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_anamnesis")
    .select(COLUMNS)
    .eq("client_id", clientId)
    .maybeSingle()
    .returns<ClientAnamnesis>();

  if (error) throw error;
  return data;
}

// Client-safe subset — everything the client themselves are allowed to see
// back, i.e. everything except adminNotes (see schema.ts comment on
// clientAnamnesis: provider-private, app-layer enforced).
const CLIENT_COLUMNS = COLUMNS.replace(/,?\s*adminNotes:admin_notes/, "");

export type MyAnamnesis = Omit<ClientAnamnesis, "adminNotes">;

export async function getMyAnamnesis(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_anamnesis")
    .select(CLIENT_COLUMNS)
    .eq("client_id", clientId)
    .maybeSingle()
    .returns<MyAnamnesis>();

  if (error) throw error;
  return data;
}

export type ClientGoalHistoryRow = {
  id: string;
  primaryGoal: string | null;
  targetWeightKg: number | null;
  changedBy: "admin" | "client";
  note: string | null;
  createdAt: string;
};

// Every primaryGoal/targetWeightKg value the row above has ever replaced —
// see client_goal_history in schema.ts and pairGoalHistory (src/lib/goal.ts),
// which turns this newest-first snapshot list into old→new rows for
// display. RLS (client_goal_history_select_provider/_select_client) already
// scopes this to whichever role calls it, same pattern as
// getClientMeasurements.
export async function getClientGoalHistory(
  clientId: string
): Promise<ClientGoalHistoryRow[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_goal_history")
    .select(
      "id, primaryGoal:primary_goal, targetWeightKg:target_weight_kg, changedBy:changed_by, note, createdAt:created_at"
    )
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .returns<ClientGoalHistoryRow[]>();

  if (error) throw error;
  return data ?? [];
}
