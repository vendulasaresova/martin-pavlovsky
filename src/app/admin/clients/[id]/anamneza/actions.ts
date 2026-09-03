"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { createClient } from "@/lib/supabase/server";

function str(formData: FormData, name: string) {
  const v = String(formData.get(name) ?? "").trim();
  return v || null;
}

function num(formData: FormData, name: string) {
  const v = formData.get(name);
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function checkboxGroup(formData: FormData, name: string) {
  return formData.getAll(name).map(String);
}

export async function saveClientAnamnesis(
  clientId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id")
    .eq("id", clientId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (!client) redirect("/admin/clients");

  const { error } = await supabase.from("client_anamnesis").upsert(
    {
      client_id: clientId,
      birth_date: str(formData, "birthDate"),
      sex: str(formData, "sex"),
      height_cm: num(formData, "heightCm"),
      current_weight_kg: num(formData, "currentWeightKg"),
      waist_cm: num(formData, "waistCm"),
      hip_cm: num(formData, "hipCm"),
      primary_goal: str(formData, "primaryGoal"),
      target_weight_kg: num(formData, "targetWeightKg"),
      secondary_goals: checkboxGroup(formData, "secondaryGoals"),
      health_issues: checkboxGroup(formData, "healthIssues"),
      health_issues_other: str(formData, "healthIssuesOther"),
      medications: str(formData, "medications"),
      supplements: str(formData, "supplements"),
      supplements_monthly_cost_czk: num(
        formData,
        "supplementsMonthlyCostCzk"
      ),
      family_history_exists: str(formData, "familyHistoryExists"),
      family_history_types: checkboxGroup(formData, "familyHistoryTypes"),
      family_history_detail: str(formData, "familyHistoryDetail"),
      allergies: str(formData, "allergies"),
      intolerances: str(formData, "intolerances"),
      diet_direction: str(formData, "dietDirection"),
      diet_direction_other: str(formData, "dietDirectionOther"),
      past_diets: str(formData, "pastDiets"),
      past_diets_experience: str(formData, "pastDietsExperience"),
      work_type: str(formData, "workType"),
      shift_work: str(formData, "shiftWork"),
      sleep_time: str(formData, "sleepTime"),
      wake_time: str(formData, "wakeTime"),
      sleep_quality: str(formData, "sleepQuality"),
      exercise_frequency: str(formData, "exerciseFrequency"),
      sports: str(formData, "sports"),
      training_frequency_per_week: num(
        formData,
        "trainingFrequencyPerWeek"
      ),
      meal_regularity: str(formData, "mealRegularity"),
      meal_types_per_day: checkboxGroup(formData, "mealTypesPerDay"),
      where_eats: str(formData, "whereEats"),
      eating_out_frequency: str(formData, "eatingOutFrequency"),
      breakfast_description: str(formData, "breakfastDescription"),
      morning_snack_description: str(formData, "morningSnackDescription"),
      lunch_description: str(formData, "lunchDescription"),
      afternoon_snack_description: str(
        formData,
        "afternoonSnackDescription"
      ),
      dinner_description: str(formData, "dinnerDescription"),
      second_dinner_description: str(formData, "secondDinnerDescription"),
      unwanted_foods: str(formData, "unwantedFoods"),
      fluid_intake_liters: num(formData, "fluidIntakeLiters"),
      coffee_type: str(formData, "coffeeType"),
      coffee_cups_per_day: num(formData, "coffeeCupsPerDay"),
      alcohol_frequency: str(formData, "alcoholFrequency"),
      smoking: str(formData, "smoking"),
      why_now: str(formData, "whyNow"),
      commitment_level: str(formData, "commitmentLevel"),
      found_via: str(formData, "foundVia"),
      additional_notes: str(formData, "additionalNotes"),
      admin_notes: str(formData, "adminNotes"),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "client_id" }
  );

  if (error) {
    redirect(
      `/admin/clients/${clientId}/anamneza?error=${encodeURIComponent(
        "Uložení se nepodařilo."
      )}`
    );
  }

  revalidatePath(`/admin/clients/${clientId}/anamneza`);
  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}/anamneza?saved=1`);
}
