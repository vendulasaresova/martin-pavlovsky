"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  isMacroCategory,
  mealMacroTargetGrams,
  suggestFoodPortion,
} from "@/lib/nutrition-autofill";
import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

// RLS already restricts every nutrition_plan* row to the calling provider's
// own clients (see schema.ts), so a lookup that returns nothing here always
// means "doesn't exist or isn't yours" — either way, the caller redirects.
// Nutrition plans are keyed by assignmentId (1:1), unlike training's planId.
async function getContext(
  supabase: SupabaseServerClient,
  assignmentId: string
) {
  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .maybeSingle<{ clientId: string }>();

  if (!assignment) return null;

  const { data: plan } = await supabase
    .from("nutrition_plans")
    .select("id")
    .eq("assignment_id", assignmentId)
    .maybeSingle<{ id: string }>();

  if (!plan) return null;

  return { planId: plan.id, clientId: assignment.clientId };
}

function revalidatePlan(clientId: string, assignmentId: string) {
  revalidatePath(`/admin/clients/${clientId}/nutrition-plan/${assignmentId}`);
}

function parsePositiveInt(raw: FormDataEntryValue | null) {
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

function parseOptionalInt(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

// Editable grid fields (grams/energyKcal) start at 0 as a "not filled in
// yet" placeholder — unlike the create-time fields above, 0 is a valid,
// expected value here, not a validation failure.
function parseNonNegativeInt(raw: FormDataEntryValue | null) {
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
}

export async function updateNutritionPlanMacros(
  assignmentId: string,
  formData: FormData
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  const title = String(formData.get("title") ?? "").trim() || "Výživový přehled";
  const subtitle = String(formData.get("subtitle") ?? "").trim() || null;
  const dailyKcal = parsePositiveInt(formData.get("dailyKcal"));
  const proteinG = parsePositiveInt(formData.get("proteinG"));
  const carbG = parsePositiveInt(formData.get("carbG"));
  const fatG = parsePositiveInt(formData.get("fatG"));

  if (!dailyKcal || !proteinG || !carbG || !fatG) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  await supabase
    .from("nutrition_plans")
    .update({
      title,
      subtitle,
      daily_kcal: dailyKcal,
      protein_g: proteinG,
      carb_g: carbG,
      fat_g: fatG,
    })
    .eq("id", ctx.planId);

  revalidatePlan(ctx.clientId, assignmentId);
}

export async function deleteNutritionPlan(assignmentId: string) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  await supabase.from("nutrition_plans").delete().eq("id", ctx.planId);

  revalidatePath(`/admin/clients/${ctx.clientId}`);
  redirect(`/admin/clients/${ctx.clientId}`);
}

export async function addNutritionMealTarget(
  assignmentId: string,
  formData: FormData
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  const mealType = String(formData.get("mealType") ?? "").trim();
  const pctOfDaily = parsePositiveInt(formData.get("pctOfDaily"));
  const requiredScore = parseOptionalInt(formData.get("requiredScore"));

  if (!mealType || !pctOfDaily) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  const { count } = await supabase
    .from("nutrition_plan_meal_targets")
    .select("id", { count: "exact", head: true })
    .eq("plan_id", ctx.planId);

  const { data: target, error } = await supabase
    .from("nutrition_plan_meal_targets")
    .insert({
      plan_id: ctx.planId,
      assignment_id: assignmentId,
      meal_type: mealType,
      pct_of_daily: pctOfDaily,
      required_score: requiredScore,
      sort_order: count ?? 0,
    })
    .select("id")
    .single();

  if (!error && target) {
    // Every client picks from essentially the same food catalog for a meal
    // — only the portion sizes differ — so a new meal target starts out
    // pre-seeded with the whole catalog (grams/kcal blank) instead of
    // making the provider search and add each food one at a time.
    const { data: foods } = await supabase
      .from("nutrition_foods")
      .select("id")
      .order("macro", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .returns<{ id: string }[]>();

    if (foods && foods.length > 0) {
      await supabase.from("nutrition_plan_food_items").insert(
        foods.map((food, index) => ({
          meal_target_id: target.id,
          assignment_id: assignmentId,
          food_id: food.id,
          score: null,
          portion_note: null,
          grams: 0,
          energy_kcal: 0,
          sort_order: index,
        }))
      );
    }
  }

  revalidatePlan(ctx.clientId, assignmentId);
}

export async function deleteNutritionMealTarget(
  assignmentId: string,
  mealTargetId: string
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_meal_targets")
    .delete()
    .eq("id", mealTargetId);

  revalidatePlan(ctx.clientId, assignmentId);
}

// For re-adding a food that was removed from this meal, or one added to
// the catalog after this meal was created — the normal case is that a
// meal target already comes pre-seeded with the full catalog (see
// addNutritionMealTarget), so this is the exception path, not the default
// workflow. Starts blank like every seeded row; the provider fills in the
// numbers inline afterward.
export async function addNutritionFoodItem(
  assignmentId: string,
  mealTargetId: string,
  formData: FormData
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  const foodId = String(formData.get("foodId") ?? "").trim();
  if (!foodId) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  const { count } = await supabase
    .from("nutrition_plan_food_items")
    .select("id", { count: "exact", head: true })
    .eq("meal_target_id", mealTargetId);

  await supabase.from("nutrition_plan_food_items").insert({
    meal_target_id: mealTargetId,
    assignment_id: assignmentId,
    food_id: foodId,
    score: null,
    portion_note: null,
    grams: 0,
    energy_kcal: 0,
    sort_order: count ?? 0,
  });

  revalidatePlan(ctx.clientId, assignmentId);
}

// The primary editing action for the pre-seeded grid — updates one food
// item's score/portion/grams/kcal in place.
export async function updateNutritionFoodItem(
  assignmentId: string,
  foodItemId: string,
  formData: FormData
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  const score = parseOptionalInt(formData.get("score"));
  const portionNote = String(formData.get("portionNote") ?? "").trim() || null;
  const grams = parseNonNegativeInt(formData.get("grams"));
  const energyKcal = parseNonNegativeInt(formData.get("energyKcal"));

  await supabase
    .from("nutrition_plan_food_items")
    .update({
      score,
      portion_note: portionNote,
      grams,
      energy_kcal: energyKcal,
    })
    .eq("id", foodItemId);

  revalidatePlan(ctx.clientId, assignmentId);
}

const MACRO_DENSITY_COLUMN: Record<string, string> = {
  Bílkoviny: "protein_g_per_100g",
  Sacharidy: "carb_g_per_100g",
  Tuky: "fat_g_per_100g",
};

// Bulk-computes grams + kcal for every food in one macro section of one
// meal, scaled off the plan's daily macro target and each food's own
// per-100g density (see nutrition-autofill.ts for the math). A row that
// doesn't have a score yet defaults to 1 (one "exchange unit") and gets
// that score persisted; a row without nutrition-facts data for this macro
// (still-unfilled catalog entries) is left untouched rather than zeroed.
export async function autoFillMealTargetMacro(
  assignmentId: string,
  mealTargetId: string,
  macro: string
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  const densityColumn = MACRO_DENSITY_COLUMN[macro];
  if (!isMacroCategory(macro) || !densityColumn) {
    redirect(`/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`);
  }

  const [{ data: target }, { data: plan }] = await Promise.all([
    supabase
      .from("nutrition_plan_meal_targets")
      .select("pctOfDaily:pct_of_daily, requiredScore:required_score")
      .eq("id", mealTargetId)
      .maybeSingle<{ pctOfDaily: number; requiredScore: number | null }>(),
    supabase
      .from("nutrition_plans")
      .select("proteinG:protein_g, carbG:carb_g, fatG:fat_g")
      .eq("id", ctx.planId)
      .maybeSingle<{ proteinG: number; carbG: number; fatG: number }>(),
  ]);

  if (!target?.requiredScore || !plan) {
    redirect(`/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`);
  }

  const mealMacroTargetG = mealMacroTargetGrams(macro, plan, target.pctOfDaily);

  const { data: items } = await supabase
    .from("nutrition_plan_food_items")
    .select(
      `id, score,
       food:nutrition_foods ( macro, energyKcalPer100g:energy_kcal_per_100g, density:${densityColumn} )`
    )
    .eq("meal_target_id", mealTargetId)
    .returns<
      {
        id: string;
        score: number | null;
        food: {
          macro: string;
          energyKcalPer100g: number | null;
          density: number | null;
        } | null;
      }[]
    >();

  await Promise.all(
    (items ?? []).map((item) => {
      // The query above scopes by meal_target_id only — a meal's food
      // items span all three macros, so without this check every food
      // (not just this macro's) would get overwritten using this macro's
      // density column, e.g. brambory "filled" from its tiny protein
      // density instead of being skipped.
      if (!item.food || item.food.macro !== macro) return null;
      const { energyKcalPer100g, density } = item.food;
      if (energyKcalPer100g == null || density == null || density <= 0) {
        return null;
      }

      const score = item.score ?? 1;
      const { grams, energyKcal } = suggestFoodPortion({
        macroDensityPer100g: density,
        energyKcalPer100g,
        mealMacroTargetG,
        requiredScore: target.requiredScore!,
        score,
      });

      return supabase
        .from("nutrition_plan_food_items")
        .update({ grams, energy_kcal: energyKcal, score })
        .eq("id", item.id);
    })
  );

  revalidatePlan(ctx.clientId, assignmentId);
}

export async function deleteNutritionFoodItem(
  assignmentId: string,
  foodItemId: string
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_food_items")
    .delete()
    .eq("id", foodItemId);

  revalidatePlan(ctx.clientId, assignmentId);
}

// Grows the shared catalog in place — no separate catalog-management page
// this pass (see the makeover plan). Any authenticated provider can insert
// (nutrition_foods is shared across every client, same as service_types).
// Only lands as a row in *this* meal target — existing meal targets were
// already seeded before this food existed, so they don't retroactively
// pick it up.
export async function createNutritionFood(
  assignmentId: string,
  mealTargetId: string,
  formData: FormData
) {
  await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId);
  if (!ctx) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  const macro = String(formData.get("macro") ?? "").trim();

  if (!name || !macro) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  const { data: food, error } = await supabase
    .from("nutrition_foods")
    .insert({ name, macro })
    .select("id")
    .single();

  if (!error && food) {
    const { count } = await supabase
      .from("nutrition_plan_food_items")
      .select("id", { count: "exact", head: true })
      .eq("meal_target_id", mealTargetId);

    await supabase.from("nutrition_plan_food_items").insert({
      meal_target_id: mealTargetId,
      assignment_id: assignmentId,
      food_id: food.id,
      score: null,
      portion_note: null,
      grams: 0,
      energy_kcal: 0,
      sort_order: count ?? 0,
    });
  }

  revalidatePlan(ctx.clientId, assignmentId);
}
