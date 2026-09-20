"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  adjustedProteinTargetG,
  isMacroCategory,
  mealMacroTargetGrams,
  suggestFoodPortion,
} from "@/lib/nutrition-autofill";
import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

// RLS already restricts every nutrition_plan* row to the calling provider's
// own clients (see schema.ts) — the explicit provider_id check below is
// defense-in-depth on top of that, matching the pattern the rest of the
// admin actions use (e.g. assertOwnsClient in admin/clients/actions.ts), so
// a lookup that returns nothing here always means "doesn't exist or isn't
// yours" either way, the caller redirects.
// Nutrition plans are keyed by assignmentId (1:1), unlike training's planId.
async function getContext(
  supabase: SupabaseServerClient,
  assignmentId: string,
  providerId: string
) {
  const { data: assignment } = await supabase
    .from("client_service_assignments")
    .select("clientId:client_id")
    .eq("id", assignmentId)
    .eq("provider_id", providerId)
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
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  const title = String(formData.get("title") ?? "").trim() || "Výživový přehled";
  const subtitle = String(formData.get("subtitle") ?? "").trim() || null;
  const dailyKcal = parsePositiveInt(formData.get("dailyKcal"));
  const proteinG = parsePositiveInt(formData.get("proteinG"));
  const carbG = parsePositiveInt(formData.get("carbG"));
  const fatG = parsePositiveInt(formData.get("fatG"));
  // Only ever set via the CEP calculator's "Použít vypočtené CEP" button —
  // null/0 just means dailyKcal was typed in directly instead.
  const pal = String(formData.get("pal") ?? "").trim() || null;
  const deficitSurplus = parseOptionalInt(formData.get("deficitSurplus")) ?? 0;

  if (!dailyKcal || !proteinG || !carbG || !fatG) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  // Snapshot what's about to be overwritten (see nutritionPlanMacroHistory,
  // schema.ts) — nutrition_plans.assignment_id is unique, so without this
  // an edit here silently loses whatever the previous target used to be.
  // Every save on this drawer is an intentional macro change (unlike the
  // anamnesis form, which bundles ~50 unrelated fields per save), so this
  // doesn't diff old vs new first.
  const { data: previous } = await supabase
    .from("nutrition_plans")
    .select(
      "title, subtitle, dailyKcal:daily_kcal, proteinG:protein_g, carbG:carb_g, fatG:fat_g"
    )
    .eq("id", ctx.planId)
    .maybeSingle<{
      title: string;
      subtitle: string | null;
      dailyKcal: number;
      proteinG: number;
      carbG: number;
      fatG: number;
    }>();

  await supabase
    .from("nutrition_plans")
    .update({
      title,
      subtitle,
      daily_kcal: dailyKcal,
      protein_g: proteinG,
      carb_g: carbG,
      fat_g: fatG,
      pal,
      deficit_surplus: deficitSurplus,
    })
    .eq("id", ctx.planId);

  if (previous) {
    await supabase.from("nutrition_plan_macro_history").insert({
      plan_id: ctx.planId,
      assignment_id: assignmentId,
      title: previous.title,
      subtitle: previous.subtitle,
      daily_kcal: previous.dailyKcal,
      protein_g: previous.proteinG,
      carb_g: previous.carbG,
      fat_g: previous.fatG,
    });
  }

  revalidatePlan(ctx.clientId, assignmentId);
  // The client detail page's Výživový plán card shows this same title (see
  // ClientDetailPage's vyziva section) — without this it'd keep showing the
  // stale one until some unrelated navigation happened to revalidate it.
  revalidatePath(`/admin/clients/${ctx.clientId}`);
}

export async function deleteNutritionPlan(assignmentId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase.from("nutrition_plans").delete().eq("id", ctx.planId);

  revalidatePath(`/admin/clients/${ctx.clientId}`);
  redirect(`/admin/clients/${ctx.clientId}`);
}

export type MealTargetDraft = {
  mealType: string;
  pctOfDaily: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  requiredScore: number | null;
};

// Called directly from the "Přidat jídla" / "Upravit jídla" wizard (see
// AddMealsWizard in nutrition-plan-editor.tsx) with the FULL desired set of
// meals — not just newly-added ones — so this reconciles against whatever
// already exists rather than only ever inserting: a mealType present before
// and still present gets updated in place (its food items untouched — this
// is just adjusting the split, not recreating the meal), a mealType that's
// gone missing gets deleted (cascades to its food items), and a genuinely
// new mealType gets inserted with the catalog pre-seeded exactly like
// before. Same wizard/action for first-time setup and later edits — on
// first use there's simply nothing to update or delete yet.
export async function saveNutritionMealTargets(
  assignmentId: string,
  drafts: MealTargetDraft[]
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  const validDrafts = drafts.filter(
    (draft) => draft.mealType.trim() && draft.pctOfDaily > 0
  );

  const { data: existingTargets } = await supabase
    .from("nutrition_plan_meal_targets")
    .select("id, mealType:meal_type")
    .eq("plan_id", ctx.planId)
    .returns<{ id: string; mealType: string }[]>();

  const existingIdByType = new Map(
    (existingTargets ?? []).map((t) => [t.mealType, t.id])
  );
  const draftTypes = new Set(validDrafts.map((d) => d.mealType));

  const idsToDelete = (existingTargets ?? [])
    .filter((t) => !draftTypes.has(t.mealType))
    .map((t) => t.id);
  if (idsToDelete.length > 0) {
    await supabase
      .from("nutrition_plan_meal_targets")
      .delete()
      .in("id", idsToDelete);
  }

  const toUpdate = validDrafts.filter((d) => existingIdByType.has(d.mealType));
  for (const draft of toUpdate) {
    await supabase
      .from("nutrition_plan_meal_targets")
      .update({
        pct_of_daily: draft.pctOfDaily,
        protein_g: draft.proteinG,
        carb_g: draft.carbG,
        fat_g: draft.fatG,
        required_score: draft.requiredScore,
      })
      .eq("id", existingIdByType.get(draft.mealType)!);
  }

  const toInsert = validDrafts.filter((d) => !existingIdByType.has(d.mealType));
  if (toInsert.length === 0) {
    revalidatePlan(ctx.clientId, assignmentId);
    return;
  }

  const { count } = await supabase
    .from("nutrition_plan_meal_targets")
    .select("id", { count: "exact", head: true })
    .eq("plan_id", ctx.planId);

  const { data: foods } = await supabase
    .from("nutrition_foods")
    .select(
      `id, macro,
       energyKcalPer100g:energy_kcal_per_100g,
       proteinG:protein_g_per_100g,
       carbG:carb_g_per_100g,
       fatG:fat_g_per_100g`
    )
    .order("macro", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<
      {
        id: string;
        macro: string;
        energyKcalPer100g: number | null;
        proteinG: number | null;
        carbG: number | null;
        fatG: number | null;
      }[]
    >();

  const baseSortOrder = count ?? 0;

  for (const [index, draft] of toInsert.entries()) {
    const { data: target, error } = await supabase
      .from("nutrition_plan_meal_targets")
      .insert({
        plan_id: ctx.planId,
        assignment_id: assignmentId,
        meal_type: draft.mealType,
        pct_of_daily: draft.pctOfDaily,
        protein_g: draft.proteinG,
        carb_g: draft.carbG,
        fat_g: draft.fatG,
        required_score: draft.requiredScore,
        sort_order: baseSortOrder + index,
      })
      .select("id")
      .single();

    if (error || !target) continue;

    // Every client picks from essentially the same food catalog for a meal
    // — only the portion sizes differ — so a new meal target starts out
    // pre-seeded with the whole catalog instead of making the provider
    // search and add each food one at a time. When a cílové skóre was given
    // up front, portions are computed immediately too (same math as
    // autoFillMealTargetMacro's "Dopočítat gramáž", run once for all three
    // macros here) — a coach setting up a meal shouldn't have to open each
    // macro section and click a button just to see the same numbers that
    // could already be derived from what they just typed in.
    if (!foods || foods.length === 0) continue;

    // Same protein-from-carbs netting as autoFillMealTargetMacro — a meal
    // set up with a cílové skóre up front shouldn't get double-counted
    // protein (once via its Sacharidy foods, again via its Bílkoviny foods).
    const mealMacroTargetByMacro = {
      Bílkoviny: adjustedProteinTargetG(draft.proteinG, draft.carbG) ?? draft.proteinG,
      Sacharidy: draft.carbG,
      Tuky: draft.fatG,
    };

    await supabase.from("nutrition_plan_food_items").insert(
      foods.map((food, foodIndex) => {
        const density = isMacroCategory(food.macro)
          ? MACRO_DENSITY[food.macro](food)
          : null;

        let score: number | null = null;
        let grams = 0;
        let energyKcal = 0;
        if (
          draft.requiredScore != null &&
          isMacroCategory(food.macro) &&
          food.energyKcalPer100g != null &&
          density != null &&
          density > 0
        ) {
          score = 1;
          const result = suggestFoodPortion({
            macroDensityPer100g: density,
            energyKcalPer100g: food.energyKcalPer100g,
            mealMacroTargetG: mealMacroTargetByMacro[food.macro],
            requiredScore: draft.requiredScore,
            score,
          });
          grams = result.grams;
          energyKcal = result.energyKcal;
        }

        return {
          meal_target_id: target.id,
          assignment_id: assignmentId,
          food_id: food.id,
          score,
          portion_note: null,
          grams,
          energy_kcal: energyKcal,
          sort_order: foodIndex,
        };
      })
    );
  }

  revalidatePlan(ctx.clientId, assignmentId);
}

export async function deleteNutritionPlanMacroHistoryEntry(
  assignmentId: string,
  historyId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_macro_history")
    .delete()
    .eq("id", historyId);

  revalidatePlan(ctx.clientId, assignmentId);
}

export async function deleteNutritionMealTarget(
  assignmentId: string,
  mealTargetId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_meal_targets")
    .delete()
    .eq("id", mealTargetId);

  revalidatePlan(ctx.clientId, assignmentId);
}

// Called directly (useTransition) from MealFoodsDrawer's own "% z CEP +
// makra" edit section — the only place a meal target's own split (as
// opposed to its food items) can be changed after AddMealsWizard first
// created it.
export async function updateNutritionMealTarget(
  assignmentId: string,
  mealTargetId: string,
  data: {
    pctOfDaily: number;
    proteinG: number;
    carbG: number;
    fatG: number;
    requiredScore: number | null;
  }
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_meal_targets")
    .update({
      pct_of_daily: data.pctOfDaily,
      protein_g: data.proteinG,
      carb_g: data.carbG,
      fat_g: data.fatG,
      required_score: data.requiredScore,
    })
    .eq("id", mealTargetId);

  revalidatePlan(ctx.clientId, assignmentId);
}

// For re-adding a food that was removed from this meal, or one added to
// the catalog after this meal was created — the normal case is that a
// meal target already comes pre-seeded with the full catalog (see
// addNutritionMealTargets), so this is the exception path, not the default
// workflow. Starts blank like every seeded row; the provider fills in the
// numbers inline afterward.
export async function addNutritionFoodItem(
  assignmentId: string,
  mealTargetId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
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
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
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

// Same mapping as MACRO_DENSITY_COLUMN, but as a field accessor — used where
// a food's three density columns were already fetched together (camelCased)
// instead of picked dynamically via a single column name.
const MACRO_DENSITY: Record<
  string,
  (food: {
    proteinG: number | null;
    carbG: number | null;
    fatG: number | null;
  }) => number | null
> = {
  Bílkoviny: (food) => food.proteinG,
  Sacharidy: (food) => food.carbG,
  Tuky: (food) => food.fatG,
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
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  const densityColumn = MACRO_DENSITY_COLUMN[macro];
  if (!isMacroCategory(macro) || !densityColumn) {
    redirect(`/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`);
  }

  const [{ data: target }, { data: plan }] = await Promise.all([
    supabase
      .from("nutrition_plan_meal_targets")
      .select(
        "pctOfDaily:pct_of_daily, proteinG:protein_g, carbG:carb_g, fatG:fat_g, requiredScore:required_score"
      )
      .eq("id", mealTargetId)
      .maybeSingle<{
        pctOfDaily: number;
        proteinG: number | null;
        carbG: number | null;
        fatG: number | null;
        requiredScore: number | null;
      }>(),
    supabase
      .from("nutrition_plans")
      .select("proteinG:protein_g, carbG:carb_g, fatG:fat_g")
      .eq("id", ctx.planId)
      .maybeSingle<{ proteinG: number; carbG: number; fatG: number }>(),
  ]);

  if (!target || !plan) {
    redirect(`/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`);
  }

  // "Cílové skóre" is an optional field (MealMacroEditor) — most jídla
  // never set one. Defaulting to 1 here (matching each food item's own
  // score ?? 1 below) means "Dopočítat" works immediately: every food is
  // sized to deliver the meal's full macro target on its own, i.e. an
  // exchange list of interchangeable single-food options.
  const requiredScore = target.requiredScore ?? 1;

  const explicitMealMacroG =
    macro === "Bílkoviny"
      ? target.proteinG
      : macro === "Sacharidy"
        ? target.carbG
        : target.fatG;
  const rawMealMacroTargetG =
    explicitMealMacroG ?? mealMacroTargetGrams(macro, plan, target.pctOfDaily);
  // Bílkoviny's real target nets out the protein its own meal's Sacharidy
  // foods already deliver for free — see adjustedProteinTargetG. Mirrors
  // the same subtraction shown on the accordion header in MacroSection.
  const mealMacroTargetG =
    macro === "Bílkoviny"
      ? (adjustedProteinTargetG(
          rawMealMacroTargetG,
          target.carbG ?? mealMacroTargetGrams("Sacharidy", plan, target.pctOfDaily)
        ) ?? 0)
      : rawMealMacroTargetG;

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
        requiredScore,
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
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_food_items")
    .delete()
    .eq("id", foodItemId);

  revalidatePlan(ctx.clientId, assignmentId);
}

// Short "what a meal could look like" examples shown to every client whose
// plan has this meal type (see the client zone's meal page) — keyed by
// mealType only, not by assignment, same shared-catalog shape as
// nutrition_foods. Grown in place from whichever client's plan the provider
// happens to be editing; assignmentId here is only for resolving clientId
// to revalidate this page, not for scoping the write.
export async function createNutritionRecipe(
  assignmentId: string,
  mealType: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name || !description) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  const { count } = await supabase
    .from("nutrition_recipes")
    .select("id", { count: "exact", head: true })
    .eq("meal_type", mealType);

  await supabase.from("nutrition_recipes").insert({
    meal_type: mealType,
    name,
    description,
    sort_order: count ?? 0,
  });

  revalidatePlan(ctx.clientId, assignmentId);
}

export async function updateNutritionRecipe(
  assignmentId: string,
  recipeId: string,
  formData: FormData
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!name || !description) {
    redirect(
      `/admin/clients/${ctx.clientId}/nutrition-plan/${assignmentId}`
    );
  }

  await supabase
    .from("nutrition_recipes")
    .update({ name, description })
    .eq("id", recipeId);

  revalidatePlan(ctx.clientId, assignmentId);
}

// Safe to actually delete (unlike a nutrition_foods row) — nothing else
// references a recipe by id, it's just a card shown on the client's meal
// page.
export async function deleteNutritionRecipe(
  assignmentId: string,
  recipeId: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase.from("nutrition_recipes").delete().eq("id", recipeId);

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
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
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
