// Auto-fill math for the admin nutrition editor's food grid. Mirrors a
// classic "food exchange" system: within one meal, every food in a macro
// column that's worth the same score should deliver roughly the same
// amount of that macro — just scaled by how dense that specific food is
// (see nutrition_foods.*PerG100 catalog fields).
//
// The chain: plan's daily macro target (g) × meal's share of the day (%)
// = how much of that macro this one meal is responsible for. Divide by the
// meal's required score to get "how many grams of the macro is 1 score
// point worth here". A food's portion is then whatever weight of *that
// food* supplies `score` points' worth of the macro, given its own
// per-100g density.

export type MacroCategory = "Bílkoviny" | "Sacharidy" | "Tuky";

export function isMacroCategory(value: string): value is MacroCategory {
  return value === "Bílkoviny" || value === "Sacharidy" || value === "Tuky";
}

export function dailyMacroGrams(
  macro: MacroCategory,
  plan: { proteinG: number; carbG: number; fatG: number }
) {
  if (macro === "Bílkoviny") return plan.proteinG;
  if (macro === "Sacharidy") return plan.carbG;
  return plan.fatG;
}

// Grams of `macro` this one meal target is responsible for.
export function mealMacroTargetGrams(
  macro: MacroCategory,
  plan: { proteinG: number; carbG: number; fatG: number },
  pctOfDaily: number
) {
  return (dailyMacroGrams(macro, plan) * pctOfDaily) / 100;
}

// Sacharidy foods aren't pure carbs — averaging protein-per-100g over
// carb-per-100g across the catalog (excluding Fazole/Čočka/Cizrna, which run
// 3-4x higher and would skew what a "typical" carb food looks like) lands
// at ~0.16 g protein per 1 g carb. A meal's carb target already delivers
// that much protein for free, so the Bílkoviny target only needs to cover
// what's left after subtracting it — otherwise the same protein gets
// planned for twice, once via Sacharidy foods and again via Bílkoviny foods.
export const PROTEIN_PER_CARB_G = 0.16;

export function adjustedProteinTargetG(
  proteinTargetG: number | null,
  carbTargetG: number | null
): number | null {
  if (proteinTargetG == null) return null;
  const fromCarbs = (carbTargetG ?? 0) * PROTEIN_PER_CARB_G;
  return Math.max(0, proteinTargetG - fromCarbs);
}

// One food's suggested grams + kcal to be worth `score` points of this
// meal's macro requirement, given that food's own per-100g density.
// Grams round to the nearest 5g — a coach writes "120 g", not "117 g".
export function suggestFoodPortion({
  macroDensityPer100g,
  energyKcalPer100g,
  mealMacroTargetG,
  requiredScore,
  score,
}: {
  macroDensityPer100g: number;
  energyKcalPer100g: number;
  mealMacroTargetG: number;
  requiredScore: number;
  score: number;
}) {
  if (macroDensityPer100g <= 0 || requiredScore <= 0) {
    return { grams: 0, energyKcal: 0 };
  }

  const gramsPerScore = mealMacroTargetG / requiredScore;
  const targetMacroG = gramsPerScore * score;
  const rawGrams = (targetMacroG / macroDensityPer100g) * 100;
  const grams = Math.max(0, Math.round(rawGrams / 5) * 5);
  const energyKcal = Math.round((grams * energyKcalPer100g) / 100);

  return { grams, energyKcal };
}
