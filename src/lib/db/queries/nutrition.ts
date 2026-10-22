import { createClient } from "@/lib/supabase/server";

export type NutritionPlanMealTarget = {
  id: string;
  mealType: string;
  pctOfDaily: number;
  // Null = no explicit per-meal split, falls back to pctOfDaily applied
  // uniformly to the plan's daily macros (see mealMacroTargetGrams).
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
  requiredScore: number | null;
};

export type NutritionPlanFoodItem = {
  id: string;
  mealTargetId: string;
  foodId: string;
  macro: string;
  name: string;
  score: number | null;
  portionNote: string | null;
  // The client's own override note — see nutritionPlanFoodItems.
  // clientPortionNote in schema.ts. Shown INSTEAD of portionNote when set
  // (never both), see MealFoodsAccordion.
  clientPortionNote: string | null;
  grams: number;
  energyKcal: number;
  // The client's own "I'm using this today" pick — see
  // toggleMealFoodItemSelection (client/actions.ts) and
  // nutritionPlanFoodItems.selectedByClient in schema.ts.
  selectedByClient: boolean;
};

export async function getNutritionPlan(assignmentId: string) {
  const supabase = await createClient();

  // A service can now carry several plans (see nutritionPlans.status,
  // schema.ts — e.g. "všední dny" + "víkend", or an old one archived
  // instead of deleted) — the client page itself only shows one at a time
  // today, so this picks the most recently created active plan. Showing
  // the client a choice between several concurrently-active plans is a
  // separate piece of work, not handled here yet.
  const { data: plan, error } = await supabase
    .from("nutrition_plans")
    .select(
      `id, title, subtitle,
       dailyKcal:daily_kcal, proteinG:protein_g, carbG:carb_g, fatG:fat_g`
    )
    .eq("assignment_id", assignmentId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
    .returns<{
      id: string;
      title: string;
      subtitle: string | null;
      dailyKcal: number;
      proteinG: number;
      carbG: number;
      fatG: number;
    }>();

  if (error) throw error;
  if (!plan) return null;

  const { data: mealTargets, error: mealTargetsError } = await supabase
    .from("nutrition_plan_meal_targets")
    .select(
      "id, mealType:meal_type, pctOfDaily:pct_of_daily, proteinG:protein_g, carbG:carb_g, fatG:fat_g, requiredScore:required_score"
    )
    .eq("plan_id", plan.id)
    .order("sort_order", { ascending: true })
    .returns<NutritionPlanMealTarget[]>();

  if (mealTargetsError) throw mealTargetsError;

  // Scoped by this plan's own meal targets, not assignment_id — with
  // several plans possible per assignment now, assignment_id alone would
  // mix in another plan's food items too.
  const mealTargetIds = (mealTargets ?? []).map((t) => t.id);
  const { data: items, error: itemsError } = mealTargetIds.length
    ? await supabase
        .from("nutrition_plan_food_items")
        .select(
          `id, mealTargetId:meal_target_id, foodId:food_id, score,
       portionNote:portion_note, clientPortionNote:client_portion_note,
       grams, energyKcal:energy_kcal,
       sortOrder:sort_order, selectedByClient:selected_by_client,
       food:nutrition_foods ( macro, name )`
        )
        .in("meal_target_id", mealTargetIds)
        .order("sort_order", { ascending: true })
        .returns<
          {
            id: string;
            mealTargetId: string;
            foodId: string;
            score: number | null;
            portionNote: string | null;
            clientPortionNote: string | null;
            grams: number;
            energyKcal: number;
            sortOrder: number;
            selectedByClient: boolean;
            food: { macro: string; name: string } | null;
          }[]
        >()
    : { data: [], error: null };

  if (itemsError) throw itemsError;

  const foodItems: NutritionPlanFoodItem[] = (items ?? []).map((item) => ({
    id: item.id,
    mealTargetId: item.mealTargetId,
    foodId: item.foodId,
    macro: item.food?.macro ?? "",
    name: item.food?.name ?? "",
    score: item.score,
    portionNote: item.portionNote,
    clientPortionNote: item.clientPortionNote,
    grams: item.grams,
    energyKcal: item.energyKcal,
    selectedByClient: item.selectedByClient,
  }));

  return { plan, mealTargets: mealTargets ?? [], foodItems };
}

export async function getAssignmentIdsWithNutritionPlan(
  assignmentIds: string[]
) {
  if (assignmentIds.length === 0) return new Set<string>();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_plans")
    .select("assignmentId:assignment_id")
    .in("assignment_id", assignmentIds)
    .returns<{ assignmentId: string }[]>();

  if (error) throw error;
  return new Set((data ?? []).map((row) => row.assignmentId));
}

export type NutritionPlanSummary = {
  id: string;
  status: "active" | "archived";
  title: string;
  dailyKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  // Which jídla (Snídaně, Svačina, Oběd…) this plan has set up, in their
  // planned order — lets the overview tile show what's actually in the
  // plan at a glance, not just its macros. Empty before any meal is added.
  mealTypes: string[];
};

// Just the numbers the admin client card shows at a glance (kcal + macro
// grams) — one batched query per page load rather than the full
// meal-targets/food-items shape getNutritionPlan returns. A service can now
// carry several plans at once (see nutritionPlans.status, schema.ts — e.g.
// "všední dny" + "víkend", or an old one kept archived instead of deleted),
// so this is a list per assignment, not a single summary.
export async function getNutritionPlanSummariesByAssignment(
  assignmentIds: string[]
): Promise<Map<string, NutritionPlanSummary[]>> {
  if (assignmentIds.length === 0) return new Map();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_plans")
    .select(
      "assignmentId:assignment_id, id, status, title, dailyKcal:daily_kcal, proteinG:protein_g, carbG:carb_g, fatG:fat_g"
    )
    .in("assignment_id", assignmentIds)
    .order("created_at", { ascending: true })
    .returns<(Omit<NutritionPlanSummary, "mealTypes"> & { assignmentId: string })[]>();

  if (error) throw error;

  const planIds = (data ?? []).map((row) => row.id);
  const { data: mealTargetRows, error: mealTargetsError } = planIds.length
    ? await supabase
        .from("nutrition_plan_meal_targets")
        .select("planId:plan_id, mealType:meal_type")
        .in("plan_id", planIds)
        .order("sort_order", { ascending: true })
        .returns<{ planId: string; mealType: string }[]>()
    : { data: [], error: null };

  if (mealTargetsError) throw mealTargetsError;

  const mealTypesByPlan = new Map<string, string[]>();
  for (const { planId, mealType } of mealTargetRows ?? []) {
    const list = mealTypesByPlan.get(planId) ?? [];
    list.push(mealType);
    mealTypesByPlan.set(planId, list);
  }

  const byAssignment = new Map<string, NutritionPlanSummary[]>();
  for (const { assignmentId, ...summary } of data ?? []) {
    const list = byAssignment.get(assignmentId) ?? [];
    list.push({ ...summary, mealTypes: mealTypesByPlan.get(summary.id) ?? [] });
    byAssignment.set(assignmentId, list);
  }
  return byAssignment;
}

// RLS (nutrition_plans_select_client) already scopes this to the current
// client's own plan — no explicit client id needed. Having a plan isn't
// enough on its own for the Výživa nav tab to show: the assignment also has
// to be marked paid by the provider (see client_service_assignments.paidAt).
export async function getClientNutritionPlanAssignmentId() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_plans")
    .select("assignmentId:assignment_id, assignment:client_service_assignments(paidAt:paid_at)")
    .returns<
      { assignmentId: string; assignment: { paidAt: string | null } | null }[]
    >();

  if (error) throw error;
  return data?.find((row) => row.assignment?.paidAt)?.assignmentId ?? null;
}

export type NutritionRecipe = {
  id: string;
  mealType: string;
  name: string;
  description: string;
};

export async function getNutritionRecipes(
  mealTypes: string[]
): Promise<NutritionRecipe[]> {
  if (mealTypes.length === 0) return [];
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_recipes")
    .select("id, mealType:meal_type, name, description")
    .in("meal_type", mealTypes)
    .order("sort_order", { ascending: true })
    .returns<NutritionRecipe[]>();

  if (error) throw error;
  return data ?? [];
}

export async function getNutritionSubstitutions() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_substitutions")
    .select(
      `id, ingredientName:ingredient_name, changeNote:change_note,
       weightBeforeG:weight_before_g, weightAfterG:weight_after_g`
    )
    .order("sort_order", { ascending: true })
    .returns<
      {
        id: string;
        ingredientName: string;
        changeNote: string;
        weightBeforeG: number;
        weightAfterG: number;
      }[]
    >();

  if (error) throw error;
  return data ?? [];
}

export type NutritionFood = {
  id: string;
  macro: string;
  name: string;
  // Per-100g values needed to classify a food into its energy-density
  // score tier client-side (see nutrition-autofill.ts's
  // sacharidyScoreTier/bilkovinyScoreTier) without a round-trip.
  energyKcalPer100g: number | null;
  carbGPer100g: number | null;
  proteinGPer100g: number | null;
  // "≈ 1½ lžíce" reference next to the editor's computed gramáž — see
  // nutrition_foods.household_unit_* (migration 0065). Null for the three
  // blended fruit-category rows.
  householdUnitLabel: string | null;
  householdUnitGrams: number | null;
};

export async function getNutritionFoods() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_foods")
    .select(
      `id, macro, name,
       energyKcalPer100g:energy_kcal_per_100g,
       carbGPer100g:carb_g_per_100g,
       proteinGPer100g:protein_g_per_100g,
       householdUnitLabel:household_unit_label,
       householdUnitGrams:household_unit_grams`
    )
    .order("macro", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<NutritionFood[]>();

  if (error) throw error;
  return data ?? [];
}

export type NutritionPlanFoodItemDetail = {
  id: string;
  foodId: string;
  foodName: string;
  macro: string;
  score: number | null;
  portionNote: string | null;
  // The client's own override note — read-only here, see
  // nutritionPlanFoodItems.clientPortionNote in schema.ts. Only the client's
  // own updateMyClientPortionNote action ever writes it.
  clientPortionNote: string | null;
  grams: number;
  energyKcal: number;
};

export type NutritionPlanMealTargetDetail = NutritionPlanMealTarget & {
  foodItems: NutritionPlanFoodItemDetail[];
};

export type NutritionPlanDetail = {
  id: string;
  assignmentId: string;
  title: string;
  subtitle: string | null;
  dailyKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  // The CEP calculator's PAL/deficit inputs used to arrive at dailyKcal —
  // weight/height/age/sex/FFM aren't stored here since those are re-read
  // live from the client's current anamnesis/InBody instead (see
  // macroPrefill in the nutrition-plan editor page). pal is null for a
  // plan whose dailyKcal was typed in directly rather than via the
  // calculator.
  pal: string | null;
  deficitSurplus: number;
  mealTargets: NutritionPlanMealTargetDetail[];
};

// Three sequential queries (plan, meal targets, food items) joined in JS
// rather than one nested select — same shape as getTrainingPlanDetail.
export async function getNutritionPlanDetail(
  planId: string
): Promise<NutritionPlanDetail | null> {
  const supabase = await createClient();

  const { data: plan, error: planError } = await supabase
    .from("nutrition_plans")
    .select(
      `id, assignmentId:assignment_id, title, subtitle,
       dailyKcal:daily_kcal, proteinG:protein_g, carbG:carb_g, fatG:fat_g,
       pal, deficitSurplus:deficit_surplus`
    )
    .eq("id", planId)
    .maybeSingle()
    .returns<{
      id: string;
      assignmentId: string;
      title: string;
      subtitle: string | null;
      dailyKcal: number;
      proteinG: number;
      carbG: number;
      fatG: number;
      pal: string | null;
      deficitSurplus: number;
    } | null>();

  if (planError) throw planError;
  if (!plan) return null;

  const { data: targetRows, error: targetsError } = await supabase
    .from("nutrition_plan_meal_targets")
    .select(
      "id, mealType:meal_type, pctOfDaily:pct_of_daily, proteinG:protein_g, carbG:carb_g, fatG:fat_g, requiredScore:required_score"
    )
    .eq("plan_id", plan.id)
    .order("sort_order", { ascending: true })
    .returns<NutritionPlanMealTarget[]>();

  if (targetsError) throw targetsError;

  const targetIds = (targetRows ?? []).map((t) => t.id);

  const { data: itemRows, error: itemsError } = targetIds.length
    ? await supabase
        .from("nutrition_plan_food_items")
        .select(
          `id, mealTargetId:meal_target_id, foodId:food_id, score,
           portionNote:portion_note, clientPortionNote:client_portion_note,
           grams, energyKcal:energy_kcal,
           sortOrder:sort_order,
           food:nutrition_foods ( macro, name )`
        )
        .in("meal_target_id", targetIds)
        .order("sort_order", { ascending: true })
        .returns<
          {
            id: string;
            mealTargetId: string;
            foodId: string;
            score: number | null;
            portionNote: string | null;
            clientPortionNote: string | null;
            grams: number;
            energyKcal: number;
            sortOrder: number;
            food: { macro: string; name: string } | null;
          }[]
        >()
    : { data: [], error: null };

  if (itemsError) throw itemsError;

  const itemsByTarget = new Map<string, NutritionPlanFoodItemDetail[]>();
  for (const item of itemRows ?? []) {
    const list = itemsByTarget.get(item.mealTargetId) ?? [];
    list.push({
      id: item.id,
      foodId: item.foodId,
      foodName: item.food?.name ?? "",
      macro: item.food?.macro ?? "",
      score: item.score,
      portionNote: item.portionNote,
      clientPortionNote: item.clientPortionNote,
      grams: item.grams,
      energyKcal: item.energyKcal,
    });
    itemsByTarget.set(item.mealTargetId, list);
  }

  const mealTargets: NutritionPlanMealTargetDetail[] = (targetRows ?? []).map(
    (target) => ({
      ...target,
      foodItems: itemsByTarget.get(target.id) ?? [],
    })
  );

  return {
    id: plan.id,
    assignmentId: plan.assignmentId,
    title: plan.title,
    subtitle: plan.subtitle,
    dailyKcal: plan.dailyKcal,
    proteinG: plan.proteinG,
    carbG: plan.carbG,
    fatG: plan.fatG,
    pal: plan.pal,
    deficitSurplus: plan.deficitSurplus,
    mealTargets,
  };
}

export type NutritionPlanMacroHistorySnapshotFoodItem = {
  foodName: string;
  macro: string;
  score: number | null;
  portionNote: string | null;
  clientPortionNote: string | null;
  grams: number;
  energyKcal: number;
};

export type NutritionPlanMacroHistorySnapshotMeal = {
  mealType: string;
  pctOfDaily: number;
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
  requiredScore: number | null;
  foodItems: NutritionPlanMacroHistorySnapshotFoodItem[];
};

export type NutritionPlanMacroHistoryRow = {
  id: string;
  title: string;
  subtitle: string | null;
  dailyKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  // Retired: was only ever set by "+ Nový plán" (startNewNutritionPlan,
  // removed — see setNutritionPlanStatus/NutritionPlanCard, which replaced
  // archive-in-place with genuinely separate plans). Existing rows are kept
  // as-is; nothing writes new ones. See schema.ts's comment on
  // nutritionPlanMacroHistory.mealSnapshot.
  mealSnapshot: NutritionPlanMacroHistorySnapshotMeal[] | null;
  createdAt: string;
};

// Every dailyKcal/macro set this plan has ever replaced — nutrition_plans
// is a single row per assignment (edits overwrite in place), so without
// this a mid-program change (e.g. hubnutí → udržení váhy) would silently
// lose whatever the previous target used to be. Snapshotted by
// updateNutritionPlanMacros right before each overwrite.
export async function getNutritionPlanMacroHistory(
  assignmentId: string
): Promise<NutritionPlanMacroHistoryRow[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("nutrition_plan_macro_history")
    .select(
      `id, title, subtitle,
       dailyKcal:daily_kcal, proteinG:protein_g, carbG:carb_g, fatG:fat_g,
       mealSnapshot:meal_snapshot, createdAt:created_at`
    )
    .eq("assignment_id", assignmentId)
    .order("created_at", { ascending: false })
    .returns<NutritionPlanMacroHistoryRow[]>();

  if (error) throw error;
  return data ?? [];
}

// A snapshot of the exact foods a client once had selectedByClient for one
// meal — see schema.ts's comment on clientNutritionFavorites for why this
// is a jsonb snapshot and not live FKs.
export type FavoriteComboItem = {
  foodId: string;
  name: string;
  macro: string;
  grams: number;
  energyKcal: number;
  tier: number | "D" | null;
};

export type FavoriteCombo = {
  id: string;
  mealType: string;
  name: string;
  // Optional "jak si to připravuju" aside — see schema.ts's comment on
  // clientNutritionFavorites.note.
  note: string | null;
  items: FavoriteComboItem[];
  createdAt: string;
};

export async function getFavoriteCombosForMeal(
  assignmentId: string,
  mealType: string
): Promise<FavoriteCombo[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_nutrition_favorites")
    .select("id, mealType:meal_type, name, note, items, createdAt:created_at")
    .eq("assignment_id", assignmentId)
    .eq("meal_type", mealType)
    .order("created_at", { ascending: false })
    .returns<FavoriteCombo[]>();

  if (error) throw error;
  return data ?? [];
}
