import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { computeMealSeedFoodItemRows, type SeedCatalogFood } from "@/lib/nutrition-autofill";

// A meal target starts out pre-seeded with the whole food catalog (see
// saveNutritionMealTargets), but that's a snapshot taken at creation time —
// a food added to the shared catalog afterwards only lands in whichever
// meal target it was added through (see createNutritionFood), not
// retroactively in every other already-existing one. Called from the
// client-facing meal page so the reference table it shows is always
// complete, without the trainer having to remember to backfill it by hand.
// A food Martin removed from this jídlo on purpose is skipped
// (nutritionPlanRemovedFoods), only foods it has never had are added.
//
// Clients can only SELECT nutrition_plan_food_items, not insert into it
// (see assignmentScopedChildPolicies in schema.ts) — the missing rows this
// computes still need writing, so that part runs through the admin client
// (bypasses RLS). Ownership is still enforced: mealTargetId/assignmentId
// only ever come from a row this same client's session was able to read
// via getNutritionPlan in the first place.
export async function backfillMissingMealFoodItems({
  mealTargetId,
  assignmentId,
  carbG,
  proteinG,
  fatG,
  requiredScore,
  mealType,
}: {
  mealTargetId: string;
  assignmentId: string;
  carbG: number;
  proteinG: number;
  fatG: number;
  requiredScore: number | null;
  // See computeMealSeedFoodItemRows — Snídaně trims out MEAT_NAMES_EXCLUDED_
  // FROM_SNIDANE, so a backfill has to know the meal type too, or it would
  // "helpfully" add those back in as newly-missing foods.
  mealType?: string;
}) {
  const supabase = await createClient();

  const [{ data: foods }, { data: existingItems }, { data: removedFoods }] = await Promise.all([
    supabase
      .from("nutrition_foods")
      .select(
        `id, macro, name,
         energyKcalPer100g:energy_kcal_per_100g,
         proteinG:protein_g_per_100g,
         carbG:carb_g_per_100g,
         fatG:fat_g_per_100g,
         householdUnitLabel:household_unit_label,
         householdUnitGrams:household_unit_grams`
      )
      .returns<SeedCatalogFood[]>(),
    supabase
      .from("nutrition_plan_food_items")
      .select("foodId:food_id")
      .eq("meal_target_id", mealTargetId)
      .returns<{ foodId: string }[]>(),
    // Removed by Martin on purpose: never put back (nutritionPlanRemovedFoods).
    supabase
      .from("nutrition_plan_removed_foods")
      .select("foodId:food_id")
      .eq("meal_target_id", mealTargetId)
      .returns<{ foodId: string }[]>(),
  ]);

  if (!foods || foods.length === 0) return;

  const presentFoodIds = new Set(
    [...(existingItems ?? []), ...(removedFoods ?? [])].map((item) => item.foodId)
  );
  const missingFoodIds = new Set(
    foods.filter((food) => !presentFoodIds.has(food.id)).map((food) => food.id)
  );
  if (missingFoodIds.size === 0) return;

  // Needs the FULL catalog, not just the missing foods — Tuky's two lists
  // are sized off Sacharidy/Bílkoviny tier averages computed across
  // everything (see computeMealSeedFoodItemRows), so recomputing from
  // scratch and then keeping only the missing rows is what gives a food
  // added today the exact same portion it would have gotten had it existed
  // when this meal target was first seeded.
  const allRows = computeMealSeedFoodItemRows({
    carbG,
    proteinG,
    fatG,
    requiredScore,
    foods,
    mealType,
  });
  const rowsToInsert = allRows.filter((row) => missingFoodIds.has(row.foodId));
  if (rowsToInsert.length === 0) return;

  const baseSortOrder = existingItems?.length ?? 0;
  const admin = createAdminClient();
  await admin.from("nutrition_plan_food_items").insert(
    rowsToInsert.map((row, index) => ({
      meal_target_id: mealTargetId,
      assignment_id: assignmentId,
      food_id: row.foodId,
      score: row.score,
      portion_note: row.portionNote,
      grams: row.grams,
      energy_kcal: row.energyKcal,
      sort_order: baseSortOrder + index,
    }))
  );
}
