import type { NutritionFood } from "@/lib/db/queries/nutrition";
import { enumerateCombos, formatHouseholdPortionNote, getFoodItemTier } from "@/lib/nutrition-autofill";

// Recepty (nutrition_recipe_library): one shared library, written with
// Martin and stored by migration. A recipe names its foods and how they
// split each slot (bílkoviny / sacharidy / tuky), e.g. ⅔ skyr + ⅓ tvaroh,
// the same way the plan's tables let foods be combined. It never stores
// amounts: each client gets them from their own plan (recipeForClient).

export type RecipeSlot = "Bílkoviny" | "Sacharidy" | "Tuky";
export const RECIPE_SLOTS: RecipeSlot[] = ["Bílkoviny", "Sacharidy", "Tuky"];

// `label`: how the recipe names the food ("olivový olej", "borůvky nebo
// maliny"), the catalog name ("Olivový / řepkový / slunečnicový olej")
// when there's none.
export type RecipeIngredient = { foodId: string; slot: RecipeSlot; share: number; label?: string };

export type LibraryRecipe = {
  id: string;
  mealTypes: string[];
  title: string;
  // One or two sentences on what the dish is, under the title.
  intro: string | null;
  minutes: number;
  // Free additions "podle chuti" (zelenina, koření...), comma-separated.
  extras: string | null;
  tip: string | null;
  // Photo path under /public, null = none yet.
  image: string | null;
  // Null = our shared library; set = the client's own recipe ("Tvůj recept").
  clientId: string | null;
  steps: string[];
  ingredients: RecipeIngredient[];
  // Which of the client's two Tuky rows (skóre 1 or 2) the tuky slot uses;
  // null when the recipe has no tuk.
  tukyScore: number | null;
};

type MealItem = {
  id: string;
  foodId: string;
  macro: string;
  name: string;
  score: number | null;
  grams: number;
  energyKcal: number;
};

export type ClientRecipeIngredient = {
  foodId: string;
  name: string;
  // Druh from the catalog (Maso, Ryby, ...), e.g. for filtering recipes.
  foodGroup: string | null;
  slot: RecipeSlot;
  grams: number;
  energyKcal: number;
  portion: string | null;
};

export type ClientRecipe = LibraryRecipe & {
  items: ClientRecipeIngredient[];
  totalKcal: number;
};

// The recipe for one client's jídlo, with their grams, or null when it
// doesn't fit them: a food missing from this jídlo (Martin removed it), or
// a combination that doesn't add up
// to the jídlo's skóre with their plan's skóre. A slot's skóre is that of
// its biggest share, as the help text explains for combined foods.
export function recipeForClient(
  recipe: LibraryRecipe,
  mealItems: MealItem[],
  foodsById: Map<string, NutritionFood>,
  requiredScore: number
): ClientRecipe | null {
  const slotTier: Partial<Record<RecipeSlot, number>> = {};
  const items: ClientRecipeIngredient[] = [];

  for (const slot of RECIPE_SLOTS) {
    const parts = recipe.ingredients.filter((ingredient) => ingredient.slot === slot);
    if (parts.length === 0) continue;
    const dominant = parts.reduce((best, part) => (part.share > best.share ? part : best));
    for (const part of parts) {
      const item = mealItems.find(
        (row) =>
          row.foodId === part.foodId &&
          row.macro === slot &&
          (slot !== "Tuky" || row.score === recipe.tukyScore)
      );
      if (!item) return null;

      const exact = item.grams * part.share;
      const grams = slot === "Tuky" ? Math.max(1, Math.round(exact)) : Math.max(5, Math.round(exact / 5) * 5);
      const food = foodsById.get(item.foodId);
      items.push({
        foodId: item.foodId,
        name: part.label ?? item.name.replace(/\s*\(.*\)$/, ""),
        foodGroup: food?.foodGroup ?? null,
        slot,
        grams,
        energyKcal: Math.round(item.energyKcal * (grams / item.grams || 0)),
        portion: formatHouseholdPortionNote(grams, food?.householdUnitLabel ?? null, food?.householdUnitGrams ?? null),
      });
      if (part === dominant) {
        const tier = slot === "Tuky" ? recipe.tukyScore : getFoodItemTier(item, foodsById);
        if (typeof tier !== "number") return null;
        slotTier[slot] = tier;
      }
    }
  }

  const fits = enumerateCombos(requiredScore).some(
    (combo) =>
      combo.bilkTier === slotTier.Bílkoviny &&
      combo.sachTier === slotTier.Sacharidy &&
      combo.tukyScore === (slotTier.Tuky ?? null)
  );
  if (!fits) return null;

  return { ...recipe, items, totalKcal: items.reduce((sum, item) => sum + item.energyKcal, 0) };
}
