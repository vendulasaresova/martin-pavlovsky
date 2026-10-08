"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  adjustedProteinTargetG,
  computeMealSeedFoodItemRows,
  DEFAULT_REQUIRED_SCORE,
  effectiveBilkovinyTier,
  effectiveSacharidyTier,
  formatHouseholdPortionNote,
  isMacroCategory,
  mealMacroTargetGrams,
  suggestFoodPortion,
  suggestFoodPortionForEnergy,
  tukyPointsTargetKcal,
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
  // These client-facing pages are already fully dynamic (getCurrentClient
  // reads cookies(), which opts the whole route out of the Full Route Cache
  // and the client-side Router Cache's dynamic staleTime defaults to 0 —
  // see staleTimes.md) — so on their own they already re-read the DB on
  // every visit and this call is a no-op in practice today. Kept anyway as
  // the explicit, self-documenting link between "this admin edit" and "the
  // client pages it feeds", the same way updateNutritionPlanMacros already
  // revalidates its own second consumer page — and it's the one line that
  // stops being a no-op the moment any caching option changes here.
  revalidatePath(`/client/plan/${assignmentId}`, "layout");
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

// The Skóre select (Sacharidy/Bílkoviny rows) offers "D" (doplněk — see
// nutrition-autofill.ts's DOPLNEK_NAMES) alongside numeric tiers — stored
// as 0, never a valid tier otherwise, so the column stays a plain integer
// and FoodItemRow can decode it straight back to "D".
function parseScoreValue(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  if (value === "D") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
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

  // A plain live edit — no history snapshot here (see
  // nutritionPlanMacroHistory, schema.ts). Only startNewNutritionPlan
  // ("Nový plán") writes history now: every CEP/makra tweak through this
  // drawer used to also snapshot the old numbers, which meant two
  // near-identical history rows right after "Nový plán" (its own archive,
  // then this drawer's save moments later) — a plain "Upravit" is just
  // adjusting the current numbers, not a moment worth archiving.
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

  revalidatePlan(ctx.clientId, assignmentId);
  // The client detail page's Výživový plán card shows this same title (see
  // ClientDetailPage's vyziva section) — without this it'd keep showing the
  // stale one until some unrelated navigation happened to revalidate it.
  revalidatePath(`/admin/clients/${ctx.clientId}`);
}

type MealSnapshotFoodItem = {
  foodName: string;
  macro: string;
  score: number | null;
  portionNote: string | null;
  clientPortionNote: string | null;
  grams: number;
  energyKcal: number;
};

export type MealSnapshotEntry = {
  mealType: string;
  pctOfDaily: number;
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
  requiredScore: number | null;
  foodItems: MealSnapshotFoodItem[];
};

// "+ Nový plán" — for when something changes enough (nové InBody, nový
// cíl) that the trainer wants to recompute jídla from scratch rather than
// edit the existing ones in place. Archives the CURRENT meal targets + food
// items (incl. the client's own clientPortionNote — see schema.ts) into one
// nutrition_plan_macro_history row alongside the plan's current macros
// (same row shape updateNutritionPlanMacros already writes on every macro
// edit, just also carrying a meal_snapshot here), then clears the active
// meal targets (cascades to their food items). Plan-level macros are left
// untouched — the trainer sets new ones via the existing "Upravit" drawer
// afterward, which snapshots its own before/after independently; leaving
// this action single-purpose (archive + clear jídla only) keeps it simple
// and composes fine with that existing flow.
export async function startNewNutritionPlan(assignmentId: string) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  const [{ data: plan }, { data: targets }] = await Promise.all([
    supabase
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
      }>(),
    supabase
      .from("nutrition_plan_meal_targets")
      .select(
        "id, mealType:meal_type, pctOfDaily:pct_of_daily, proteinG:protein_g, carbG:carb_g, fatG:fat_g, requiredScore:required_score"
      )
      .eq("plan_id", ctx.planId)
      .returns<
        {
          id: string;
          mealType: string;
          pctOfDaily: number;
          proteinG: number | null;
          carbG: number | null;
          fatG: number | null;
          requiredScore: number | null;
        }[]
      >(),
  ]);

  if (!plan || !targets || targets.length === 0) {
    revalidatePlan(ctx.clientId, assignmentId);
    return;
  }

  const targetIds = targets.map((t) => t.id);
  const { data: items } = await supabase
    .from("nutrition_plan_food_items")
    .select(
      `mealTargetId:meal_target_id, score,
       portionNote:portion_note, clientPortionNote:client_portion_note,
       grams, energyKcal:energy_kcal,
       food:nutrition_foods ( macro, name )`
    )
    .in("meal_target_id", targetIds)
    .returns<
      {
        mealTargetId: string;
        score: number | null;
        portionNote: string | null;
        clientPortionNote: string | null;
        grams: number;
        energyKcal: number;
        food: { macro: string; name: string } | null;
      }[]
    >();

  const itemsByTarget = new Map<string, MealSnapshotFoodItem[]>();
  for (const item of items ?? []) {
    const list = itemsByTarget.get(item.mealTargetId) ?? [];
    list.push({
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

  const mealSnapshot: MealSnapshotEntry[] = targets.map((target) => ({
    mealType: target.mealType,
    pctOfDaily: target.pctOfDaily,
    proteinG: target.proteinG,
    carbG: target.carbG,
    fatG: target.fatG,
    requiredScore: target.requiredScore,
    foodItems: itemsByTarget.get(target.id) ?? [],
  }));

  await supabase.from("nutrition_plan_macro_history").insert({
    plan_id: ctx.planId,
    assignment_id: assignmentId,
    title: plan.title,
    subtitle: plan.subtitle,
    daily_kcal: plan.dailyKcal,
    protein_g: plan.proteinG,
    carb_g: plan.carbG,
    fat_g: plan.fatG,
    meal_snapshot: mealSnapshot,
  });

  // Cascades to nutrition_plan_food_items (onDelete: cascade, schema.ts).
  await supabase
    .from("nutrition_plan_meal_targets")
    .delete()
    .in("id", targetIds);

  revalidatePlan(ctx.clientId, assignmentId);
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
      `id, macro, name,
       energyKcalPer100g:energy_kcal_per_100g,
       proteinG:protein_g_per_100g,
       carbG:carb_g_per_100g,
       fatG:fat_g_per_100g,
       householdUnitLabel:household_unit_label,
       householdUnitGrams:household_unit_grams`
    )
    .order("macro", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<
      {
        id: string;
        macro: string;
        name: string;
        energyKcalPer100g: number | null;
        proteinG: number | null;
        carbG: number | null;
        fatG: number | null;
        householdUnitLabel: string | null;
        householdUnitGrams: number | null;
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
    // autoFillMealTargetMacro) — a coach setting up a meal shouldn't have
    // to open each macro section and click a button just to see the same
    // numbers that could already be derived from what they just typed in.
    if (!foods || foods.length === 0) continue;

    const seedRows = computeMealSeedFoodItemRows({
      carbG: draft.carbG,
      proteinG: draft.proteinG,
      fatG: draft.fatG,
      requiredScore: draft.requiredScore,
      foods,
      mealType: draft.mealType,
    });

    await supabase.from("nutrition_plan_food_items").insert(
      seedRows.map((row) => ({
        meal_target_id: target.id,
        assignment_id: assignmentId,
        food_id: row.foodId,
        score: row.score,
        portion_note: row.portionNote,
        grams: row.grams,
        energy_kcal: row.energyKcal,
        sort_order: row.sortOrder,
      }))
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

  const score = parseScoreValue(formData.get("score"));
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

// One-click "Opravit" from the kombinace verification table (see
// ComboVerificationSection) — only ever touches score, unlike
// updateNutritionFoodItem's full-row form save, so it can't accidentally
// zero out an already-Dopočítáno row's grams/energy_kcal.
export async function setFoodItemScore(
  assignmentId: string,
  foodItemId: string,
  score: number
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  await supabase
    .from("nutrition_plan_food_items")
    .update({ score })
    .eq("id", foodItemId);

  revalidatePlan(ctx.clientId, assignmentId);
}

const MACRO_DENSITY_COLUMN: Record<string, string> = {
  Bílkoviny: "protein_g_per_100g",
  Sacharidy: "carb_g_per_100g",
  Tuky: "fat_g_per_100g",
};


function averageKcal(rows: { energyKcal: number }[]): number {
  const withKcal = rows.filter((row) => row.energyKcal > 0);
  if (withKcal.length === 0) return 0;
  return withKcal.reduce((sum, row) => sum + row.energyKcal, 0) / withKcal.length;
}

type TukyClassifiableItem = {
  id: string;
  score: number | null;
  grams: number;
  energyKcal: number;
  food: {
    macro: string;
    name: string;
    energyKcalPer100g: number | null;
    carbGPer100g: number | null;
    proteinGPer100g: number | null;
    householdUnitLabel: string | null;
    householdUnitGrams: number | null;
  } | null;
};

// Tuky has no single gram target to net (session decision — a flat-ratio
// gram netting like Bílkoviny's doesn't fit how these meals actually get
// composed). Instead its two "skóre" lists are sized off leftover ENERGY:
// this meal's total kcal (Atwater factors, same convention as
// macro-calculator.tsx's "součet energie ≠ 100 %" check) minus the AVERAGE
// kcal this meal's already-Dopočítáno Sacharidy/Bílkoviny tiers deliver —
// mirrors the trainer's own paper method (CEP − energie zvolených skupin =
// zbylá energie pro tuky). Which tiers actually get averaged depends on
// requiredScore (see tukyPointsTargetKcal) — a flat "Sach1+Bilk2" pairing
// only holds for skóre 4; a svačina at skóre 3 needs Sach1+Bilk1 instead,
// and using the skóre-4 pairing there undershot every svačina by ~16 %.
async function autoFillTuky(
  supabase: SupabaseServerClient,
  mealTargetId: string,
  targets: {
    carbTargetG: number;
    proteinTargetG: number;
    fatTargetG: number;
    requiredScore: number;
  }
) {
  const { data: items } = await supabase
    .from("nutrition_plan_food_items")
    .select(
      `id, score, grams, energyKcal:energy_kcal,
       food:nutrition_foods ( macro, name, energyKcalPer100g:energy_kcal_per_100g, carbGPer100g:carb_g_per_100g, proteinGPer100g:protein_g_per_100g, householdUnitLabel:household_unit_label, householdUnitGrams:household_unit_grams )`
    )
    .eq("meal_target_id", mealTargetId)
    .returns<TukyClassifiableItem[]>();

  if (!items) return;

  // A trainer's manual Skóre override (see FoodItemRow — includes "D" for
  // doplněk, stored as 0) wins over the auto-computed tier; 0 correctly
  // falls through to "not 1 and not 2" below since 0 ?? x still evaluates
  // to 0. This is the one place that override actually does something,
  // not just changes the displayed number.
  const sachTier = (item: TukyClassifiableItem) =>
    item.food?.energyKcalPer100g != null && item.food.carbGPer100g != null
      ? (item.score ??
          effectiveSacharidyTier({
            name: item.food.name,
            energyKcalPer100g: item.food.energyKcalPer100g,
            carbGPer100g: item.food.carbGPer100g,
          }))
      : null;
  const bilkTier = (item: TukyClassifiableItem) =>
    item.food?.energyKcalPer100g != null && item.food.proteinGPer100g != null
      ? (item.score ??
          effectiveBilkovinyTier({
            name: item.food.name,
            energyKcalPer100g: item.food.energyKcalPer100g,
            proteinGPer100g: item.food.proteinGPer100g,
          }))
      : null;

  const sacharidyTierKcal: Record<1 | 2, number> = {
    1: averageKcal(items.filter((i) => i.food?.macro === "Sacharidy" && i.grams > 0 && sachTier(i) === 1)),
    2: averageKcal(items.filter((i) => i.food?.macro === "Sacharidy" && i.grams > 0 && sachTier(i) === 2)),
  };
  const bilkovinyTierKcal: Record<1 | 2 | 3, number> = {
    1: averageKcal(items.filter((i) => i.food?.macro === "Bílkoviny" && i.grams > 0 && bilkTier(i) === 1)),
    2: averageKcal(items.filter((i) => i.food?.macro === "Bílkoviny" && i.grams > 0 && bilkTier(i) === 2)),
    3: averageKcal(items.filter((i) => i.food?.macro === "Bílkoviny" && i.grams > 0 && bilkTier(i) === 3)),
  };

  const mealKcal = targets.proteinTargetG * 4 + targets.carbTargetG * 4 + targets.fatTargetG * 9;
  const tukySkore1Kcal = tukyPointsTargetKcal({
    points: 1,
    requiredScore: targets.requiredScore,
    mealKcal,
    sachTierAvg: sacharidyTierKcal,
    bilkTierAvg: bilkovinyTierKcal,
  });
  const tukySkore2Kcal = tukyPointsTargetKcal({
    points: 2,
    requiredScore: targets.requiredScore,
    mealKcal,
    sachTierAvg: sacharidyTierKcal,
    bilkTierAvg: bilkovinyTierKcal,
  });

  await Promise.all(
    items.map((item) => {
      if (!item.food || item.food.macro !== "Tuky" || item.food.energyKcalPer100g == null) {
        return null;
      }
      const targetKcal = item.score === 2 ? tukySkore2Kcal : tukySkore1Kcal;
      const { grams, energyKcal } = suggestFoodPortionForEnergy(
        targetKcal,
        item.food.energyKcalPer100g
      );
      const portionNote = formatHouseholdPortionNote(
        grams,
        item.food.householdUnitLabel,
        item.food.householdUnitGrams
      );
      return supabase
        .from("nutrition_plan_food_items")
        .update({ grams, energy_kcal: energyKcal, portion_note: portionNote })
        .eq("id", item.id);
    })
  );
}

// Bulk-computes grams + kcal for every food in one macro section of one
// meal. Sacharidy/Bílkoviny: scaled off the plan's daily macro target and
// each food's own per-100g density (see nutrition-autofill.ts). Tuky: a
// different, energy-based calc entirely — see autoFillTuky.
export async function autoFillMealTargetMacro(
  assignmentId: string,
  mealTargetId: string,
  macro: string
) {
  const provider = await getCurrentProvider();
  const supabase = await createClient();

  const ctx = await getContext(supabase, assignmentId, provider.id);
  if (!ctx) redirect("/admin/clients");

  if (!isMacroCategory(macro)) {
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

  const carbTargetG = target.carbG ?? mealMacroTargetGrams("Sacharidy", plan, target.pctOfDaily);
  const proteinTargetG =
    target.proteinG ?? mealMacroTargetGrams("Bílkoviny", plan, target.pctOfDaily);
  const fatTargetG = target.fatG ?? mealMacroTargetGrams("Tuky", plan, target.pctOfDaily);
  const requiredScore = target.requiredScore ?? DEFAULT_REQUIRED_SCORE;

  if (macro === "Tuky") {
    await autoFillTuky(supabase, mealTargetId, {
      carbTargetG,
      proteinTargetG,
      fatTargetG,
      requiredScore,
    });
    revalidatePlan(ctx.clientId, assignmentId);
    return;
  }

  // "Cílové skóre" (target.requiredScore) is purely the trainer's own
  // informational note (see MealMacroEditor) — how many points their
  // manual combo of foods should add up to, 4 hlavní jídlo / 3 svačina.
  // It plays no part in this math: every food is always sized to deliver
  // the meal's full macro target on its own (requiredScore hardcoded to 1
  // below), i.e. an exchange list of interchangeable single-food options.
  const densityColumn = MACRO_DENSITY_COLUMN[macro];

  const rawMealMacroTargetG = macro === "Bílkoviny" ? proteinTargetG : carbTargetG;
  // Bílkoviny's real target nets out what this same meal's Sacharidy foods
  // already deliver for free — see adjustedProteinTargetG. Mirrors the
  // same subtraction shown on the accordion header in MacroSection.
  const mealMacroTargetG =
    macro === "Bílkoviny"
      ? (adjustedProteinTargetG(rawMealMacroTargetG, carbTargetG) ?? 0)
      : rawMealMacroTargetG;

  const { data: items } = await supabase
    .from("nutrition_plan_food_items")
    .select(
      `id,
       food:nutrition_foods ( macro, energyKcalPer100g:energy_kcal_per_100g, density:${densityColumn}, householdUnitLabel:household_unit_label, householdUnitGrams:household_unit_grams )`
    )
    .eq("meal_target_id", mealTargetId)
    .returns<
      {
        id: string;
        food: {
          macro: string;
          energyKcalPer100g: number | null;
          density: number | null;
          householdUnitLabel: string | null;
          householdUnitGrams: number | null;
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
      const { energyKcalPer100g, density, householdUnitLabel, householdUnitGrams } = item.food;
      if (energyKcalPer100g == null || density == null || density <= 0) {
        return null;
      }

      // Always "1 food = 100 % of target" (the exchange-list model) — this
      // 1 is never persisted, so the Skóre column stays free for the
      // trainer's own energy-density tier (see FoodItemRow/autoFillTuky).
      const { grams, energyKcal } = suggestFoodPortion({
        macroDensityPer100g: density,
        energyKcalPer100g,
        mealMacroTargetG,
        requiredScore: 1,
        score: 1,
      });
      const portionNote = formatHouseholdPortionNote(grams, householdUnitLabel, householdUnitGrams);

      return supabase
        .from("nutrition_plan_food_items")
        .update({ grams, energy_kcal: energyKcal, portion_note: portionNote })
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
