import type { NutritionFood } from "@/lib/db/queries/nutrition";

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

// "Cílové skóre" default (see MealMacroEditor) — how many points a jídlo's
// manual combo from the Sacharidy/Bílkoviny/Tuky tables should add up to.
// Same 4 for every meal type, including svačiny — portion sizes never
// depended on this number (Sacharidy/Bílkoviny grams are computed purely
// from the jídlo's own macro target, unaffected by score), so a svačina
// stays exactly as small as its own kcal share makes it regardless. What
// DOES depend on it is which (Sacharidy tier, Bílkoviny tier) combos are
// valid — skóre 3 structurally excludes Bílkoviny skupina 3 from ever
// appearing in a "no Tuky needed" combo (1+3=4 already exceeds 3), and
// skupina 3 is the one tier fatty enough to cover a meal's energy without
// a dedicated Tuky pick — every svačina's no-Tuky combos ran 15-17 % under
// plan as a result. Unifying to 4 fixes that with no other tradeoff (see
// session verification — all 5 combos land within ±1 % once skupina 3
// becomes reachable). Shown to the trainer as an editable-but-prefilled
// field, AND used server-side whenever a meal target's requiredScore is
// still null (autoFillTuky, saveNutritionMealTargets) — the two must stay
// in sync, since Tuky's own energy formula depends on which combos are
// valid for this number (see tukyPointsTargetKcal).
export const DEFAULT_REQUIRED_SCORE = 4;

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

// The four Sacharidy foods with far more protein than a typical carb
// source (already excluded from PROTEIN_PER_CARB_G's average). Not netted
// automatically — see legumeExtraProteinG — the trainer just gets shown
// the number and decides whether it matters for that meal.
export const LEGUME_NAMES = ["Fazole", "Čočka hnědá", "Čočka červená", "Cizrna"];

// Average protein-per-carb ratio across just these 4 legumes (~0,41 —
// roughly 2,5x PROTEIN_PER_CARB_G's catalog-wide 0,16). Purely
// informational: surfaced as a "+ bílkoviny navíc" note on legume rows so
// the trainer can eyeball it, never subtracted automatically from the
// Bílkoviny target (session decision — the swing is meal-size-dependent
// and protein-only overshoot was judged harmless, so it's not worth the
// complexity of a second, conditional target).
export const LEGUME_PROTEIN_PER_CARB_G = 0.41;

// How much more protein a legume delivers than the flat PROTEIN_PER_CARB_G
// estimate assumes, for this meal's actual Sacharidy target — the number
// shown in that "+ bílkoviny navíc" note.
export function legumeExtraProteinG(carbTargetG: number | null): number {
  if (!carbTargetG) return 0;
  return Math.round(carbTargetG * (LEGUME_PROTEIN_PER_CARB_G - PROTEIN_PER_CARB_G));
}

// Energy-density score tiers ("barvy" in the trainer's paper system) —
// purely a visual grouping/badge on the food grid, entirely separate from
// each food item's own editable `score` field (which still drives
// suggestFoodPortion elsewhere and must stay untouched by this). Computed
// from kcal needed to hit a fixed macro target, which is scale-invariant
// (kcal ÷ macro-per-100g), so the same dividing line works for any target
// size, not just the reference portion it was picked against.
//
// Sacharidy: dividing line at 200 kcal per 40 g sacharidů (ratio 5,0) —
// sits in a real gap in the catalog data (195→201 kcal), splits 27 foods
// roughly 12/11 excluding the two clear outliers (Müsli, Mléko land in
// skupina 2 either way).
export function sacharidyScoreTier(food: {
  energyKcalPer100g: number;
  carbGPer100g: number;
}): 1 | 2 {
  if (food.carbGPer100g <= 0) return 2;
  return food.energyKcalPer100g / food.carbGPer100g <= 5.0 ? 1 : 2;
}

// Bílkoviny: two dividing lines at 150 and 200 kcal per 20 g bílkovin
// (ratios 7,5 and 10,0) — both sit in real gaps (147→174 and 195→238 kcal)
// in a catalog that spans egg whites to Cheddar, splitting 33 foods
// 20/7/6.
export function bilkovinyScoreTier(food: {
  energyKcalPer100g: number;
  proteinGPer100g: number;
}): 1 | 2 | 3 {
  if (food.proteinGPer100g <= 0) return 3;
  const ratio = food.energyKcalPer100g / food.proteinGPer100g;
  if (ratio <= 7.5) return 1;
  if (ratio <= 10.0) return 2;
  return 3;
}

// "Doplněk" ("D" in the Skóre select) — a food energetic enough that
// letting it stand in as a full 1-food exchange-list option would blow up
// a combo's worst case (Mléko/Müsli in Sacharidy skupina 2, Cheddar/
// Plnotučný tvaroh in Bílkoviny skupina 3 — see session verification on
// paní Nováková's snídaně: these four alone pushed some skóre-4 combos
// 150+ kcal over plan). A doplněk food never gets its own tier — it's
// meant to be combined with a normal (skóre 1/2/3) food, each contributing
// a fraction of the target the trainer/client decides by simply dividing
// this same 100%-of-target portion (e.g. ÷2, ÷4) — no separate
// precomputed fraction, same number as any other exchange-list row.
export const DOPLNEK_NAMES = ["Mléko 1,5%", "Müsli - bez přidaného cukru", "Cheddar", "Plnotučný tvaroh 8,4%"];

export function isDoplnekFood(name: string): boolean {
  const shortName = name.match(/^(.+?)\s*\(/)?.[1] ?? name;
  return DOPLNEK_NAMES.includes(shortName);
}

// Raw/whole meat & fish cuts trimmed out of a Snídaně's pre-seeded
// Bílkoviny exchange list — nobody plans vepřová panenka for breakfast,
// and showing all 33 Bílkoviny options (11 of which are never realistic
// there) is needless choice overload for the client. Svačina/Oběd/Večeře
// keep the full list — svačina especially is often exactly a cooked
// chicken/turkey breast snack, so trimming it there would cut a genuinely
// common pick (session decision, 2026-09-29). Only affects what gets
// pre-seeded when a Snídaně is created — the trainer can always add one of
// these back to a specific plan via "+ Přidat potravinu zpět z katalogu".
export const MEAT_NAMES_EXCLUDED_FROM_SNIDANE = [
  "Candát",
  "Hovězí kýta",
  "Hovězí zadní",
  "Králičí maso",
  "Krůtí prsa",
  "Kuřecí prsa",
  "Kuřecí stehenní řízek",
  "Losos",
  "Pstruh",
  "Treska",
  "Vepřová panenka",
];

export function isMeatExcludedFromSnidane(name: string): boolean {
  return MEAT_NAMES_EXCLUDED_FROM_SNIDANE.includes(name);
}

// Wraps sacharidyScoreTier/bilkovinyScoreTier with the doplněk override —
// this is what should actually be used for classification (both the
// Skóre select's default and autoFillTuky's tier averaging), never the
// bare tier functions directly, so a doplněk food is consistently treated
// as "no tier" everywhere instead of just visually.
export function effectiveSacharidyTier(food: {
  name: string;
  energyKcalPer100g: number;
  carbGPer100g: number;
}): 1 | 2 | "D" {
  return isDoplnekFood(food.name) ? "D" : sacharidyScoreTier(food);
}

export function effectiveBilkovinyTier(food: {
  name: string;
  energyKcalPer100g: number;
  proteinGPer100g: number;
}): 1 | 2 | 3 | "D" {
  return isDoplnekFood(food.name) ? "D" : bilkovinyScoreTier(food);
}

// effectiveSacharidyTier/effectiveBilkovinyTier plus the trainer's own
// manual Skóre override (see FoodItemRow) — this is the number that
// actually applies to one specific food item's row, same fallback order as
// autoFillTuky's tier averaging (item.score ?? computed tier).
export function mergedSacharidyTier(
  food: { name: string; energyKcalPer100g: number; carbGPer100g: number },
  scoreOverride: number | null
): 1 | 2 | "D" {
  if (scoreOverride != null) return scoreOverride === 0 ? "D" : (scoreOverride as 1 | 2);
  return effectiveSacharidyTier(food);
}

export function mergedBilkovinyTier(
  food: { name: string; energyKcalPer100g: number; proteinGPer100g: number },
  scoreOverride: number | null
): 1 | 2 | 3 | "D" {
  if (scoreOverride != null) return scoreOverride === 0 ? "D" : (scoreOverride as 1 | 2 | 3);
  return effectiveBilkovinyTier(food);
}

// Combo verification — for a jídlo's actual skóre budget (4 by default, see
// DEFAULT_REQUIRED_SCORE, or whatever the trainer set), checks every valid way to
// combine one Sacharidy tier + one Bílkoviny tier + (if anything's left)
// one Tuky skóre against the meal's own planned energy, worst case
// included (see session verification on paní Nováková's snídaně — some
// combos ran 150+ kcal over plan before doplňky existed, and a few still
// run slightly over after).

export type TieredItem = {
  foodId: string;
  name: string;
  energyKcal: number;
  // Sacharidy: 1 | 2 | "D". Bílkoviny: 1 | 2 | 3 | "D". Tuky: 1 | 2 (its
  // own score field, not a computed tier, but same shape here).
  tier: number | "D";
};

// Every (sacharidyTier, bilkovinyTier, tukyScore) combination that sums to
// exactly requiredScore, tukyScore omitted once the first two already use
// up the whole budget. Mirrors the trainer's own rule: start with
// Bílkoviny, add Sacharidy, top up with Tuky only if the total isn't 4 (or
// 3) yet.
export function enumerateCombos(requiredScore: number) {
  const combos: { sachTier: 1 | 2; bilkTier: 1 | 2 | 3; tukyScore: 1 | 2 | null }[] = [];
  for (const sachTier of [1, 2] as const) {
    for (const bilkTier of [1, 2, 3] as const) {
      const remaining = requiredScore - sachTier - bilkTier;
      if (remaining === 0) combos.push({ sachTier, bilkTier, tukyScore: null });
      else if (remaining === 1) combos.push({ sachTier, bilkTier, tukyScore: 1 });
      else if (remaining === 2) combos.push({ sachTier, bilkTier, tukyScore: 2 });
      // remaining < 0 or > 2: no valid Tuky list covers it, skip.
    }
  }
  return combos;
}

// How much energy a Tuky pick worth `points` (1 or 2) needs to supply,
// for THIS meal's actual skóre budget — averaged across every valid
// (Sacharidy tier, Bílkoviny tier) combo that needs exactly that many
// points, since which pairing that is depends on requiredScore (a hlavní
// jídlo at skóre 4 has two such combos for "1 point" — Sach1+Bilk2 and
// Sach2+Bilk1 — while a svačina at skóre 3 has only Sach1+Bilk1). Getting
// this wrong previously meant every svačina undershot its plan by ~16 %,
// because the formula was hardcoded to skóre 4's specific pairing
// (Sach1+Bilk2 for "1 point") regardless of what the meal's real budget
// or valid combos were.
export function tukyPointsTargetKcal({
  points,
  requiredScore,
  mealKcal,
  sachTierAvg,
  bilkTierAvg,
}: {
  points: 1 | 2;
  requiredScore: number;
  mealKcal: number;
  sachTierAvg: Record<1 | 2, number>;
  bilkTierAvg: Record<1 | 2 | 3, number>;
}): number {
  const matches = enumerateCombos(requiredScore)
    .filter((combo) => combo.tukyScore === points)
    .map((combo) => mealKcal - sachTierAvg[combo.sachTier] - bilkTierAvg[combo.bilkTier]);
  if (matches.length === 0) return 0;
  return Math.max(0, matches.reduce((sum, value) => sum + value, 0) / matches.length);
}

function tierStats(items: TieredItem[]) {
  if (items.length === 0) return null;
  const kcals = items.map((item) => item.energyKcal).filter((kcal) => kcal > 0);
  if (kcals.length === 0) return null;
  return {
    avg: kcals.reduce((sum, kcal) => sum + kcal, 0) / kcals.length,
    min: Math.min(...kcals),
    max: Math.max(...kcals),
  };
}

export type ComboVerificationRow = {
  label: string;
  sachTier: 1 | 2;
  bilkTier: 1 | 2 | 3;
  tukyScore: 1 | 2 | null;
  avg: number;
  min: number;
  max: number;
  // > 0 when this combo's worst case (max) breaks the tolerance.
  overBy: number;
};

// 10 % of this jídlo's planned energy, capped at 60 kcal — small jídla get
// a tighter absolute budget than a flat number would give them, big jídla
// never risk more than 60 kcal even at 10 %.
export function comboTolerance(mealKcal: number): number {
  return Math.min(mealKcal * 0.1, 60);
}

export function computeComboVerification({
  sachItems,
  bilkItems,
  tukyItems,
  requiredScore,
  mealKcal,
}: {
  sachItems: TieredItem[];
  bilkItems: TieredItem[];
  tukyItems: TieredItem[];
  requiredScore: number;
  mealKcal: number;
}): ComboVerificationRow[] {
  const byTier = (items: TieredItem[], tier: number) =>
    items.filter((item) => item.tier === tier);
  const tolerance = comboTolerance(mealKcal);

  const rows: ComboVerificationRow[] = [];
  for (const combo of enumerateCombos(requiredScore)) {
    const sach = tierStats(byTier(sachItems, combo.sachTier));
    const bilk = tierStats(byTier(bilkItems, combo.bilkTier));
    const tuky = combo.tukyScore != null ? tierStats(byTier(tukyItems, combo.tukyScore)) : null;
    if (!sach || !bilk || (combo.tukyScore != null && !tuky)) continue;

    const parts = tuky ? [sach, bilk, tuky] : [sach, bilk];
    const avg = parts.reduce((sum, part) => sum + part.avg, 0);
    const min = parts.reduce((sum, part) => sum + part.min, 0);
    const max = parts.reduce((sum, part) => sum + part.max, 0);

    rows.push({
      label:
        `S${combo.sachTier}+B${combo.bilkTier}` + (combo.tukyScore != null ? `+T${combo.tukyScore}` : ""),
      sachTier: combo.sachTier,
      bilkTier: combo.bilkTier,
      tukyScore: combo.tukyScore,
      avg,
      min,
      max,
      overBy: Math.max(0, max - mealKcal - tolerance),
    });
  }
  return rows;
}

// A food only gets suggested for reclassification when there's a real gap
// to the next-cheapest food in its own tier — small, gradual differences
// (a few kcal) aren't worth narrowing a tier over; the trainer just trims
// that food's gramáž by hand for those (session decision — energie matters
// more than hitting makra to the gram).
const CLEAR_GAP_KCAL = 15;

export type ComboFixSuggestion = {
  foodId: string;
  name: string;
  fromLabel: string; // "Sacharidy skupina 1"
  toLabel: string; // "Sacharidy skupina 2" or "doplněk (D)"
  toScore: number; // 0 for D
};

// Only called for tiers actually implicated in an over-tolerance combo
// (see ComboVerificationRow.overBy). Bumping one tier up keeps a food
// available as a normal option; doplněk is the fallback when there's no
// higher tier, or bumping would just make it the new outlier there.
export function suggestComboFix(
  items: TieredItem[],
  tier: number,
  macroLabel: "Sacharidy" | "Bílkoviny",
  nextTierItems: TieredItem[] | null
): ComboFixSuggestion | null {
  const sorted = [...items].filter((item) => item.tier === tier).sort((a, b) => b.energyKcal - a.energyKcal);
  if (sorted.length < 2) return null;
  const [worst, runnerUp] = sorted;
  if (worst.energyKcal - runnerUp.energyKcal < CLEAR_GAP_KCAL) return null;

  const nextTierMax = nextTierItems?.length
    ? Math.max(...nextTierItems.map((item) => item.energyKcal))
    : null;
  const canBump = nextTierMax != null && worst.energyKcal <= nextTierMax;

  return {
    foodId: worst.foodId,
    name: worst.name,
    fromLabel: `${macroLabel} skupina ${tier}`,
    toLabel: canBump ? `${macroLabel} skupina ${tier + 1}` : "doplněk (D)",
    toScore: canBump ? tier + 1 : 0,
  };
}

// Tuky's portion math isn't macro-density-based like suggestFoodPortion —
// each of the two Tuky lists ("skóre 1"/"skóre 2") has its own energy
// (kcal) budget (see autoFillMealTargetMacro), and a food's grams is
// simply whatever weight of *that food* supplies that many kcal, given its
// own energy density. Rounds to the nearest 1g (not suggestFoodPortion's
// 5g) — denser tukové zdroje swing several kcal per 5g step, which was
// enough drift across a list that every food supposedly targets the same
// energy to be noticeable (session decision).
export function suggestFoodPortionForEnergy(
  targetKcal: number,
  energyKcalPer100g: number
) {
  if (energyKcalPer100g <= 0 || targetKcal <= 0) {
    return { grams: 0, energyKcal: 0 };
  }
  const rawGrams = (targetKcal / energyKcalPer100g) * 100;
  const grams = Math.max(0, Math.round(rawGrams));
  const energyKcal = Math.round((grams * energyKcalPer100g) / 100);
  return { grams, energyKcal };
}

// "≈ 1¼ lžíce" next to a food's computed gramáž (see nutrition_foods'
// household_unit_label/household_unit_grams, migration 0065) — rounds to
// the nearest quarter-unit and renders it with a proper Unicode fraction
// glyph instead of a decimal ("1,25"), since that's what the trainer
// actually writes on a paper plan.
const QUARTER_GLYPHS: Record<number, string> = { 1: "¼", 2: "½", 3: "¾" };

export function formatHouseholdUnitCount(
  grams: number,
  unitGrams: number
): string | null {
  if (unitGrams <= 0 || grams <= 0) return null;
  const quarters = Math.round((grams / unitGrams) * 4);
  if (quarters <= 0) return null;
  const whole = Math.floor(quarters / 4);
  const remainder = quarters % 4;
  const fraction = remainder > 0 ? QUARTER_GLYPHS[remainder] : "";
  return whole > 0 ? `${whole}${fraction}` : fraction;
}

// Czech forms of each household unit in the catalog (nutrition_foods.
// household_unit_label's first word): [1, 2–4, 5+, with a fraction].
// "1 plátek, 3 plátky, 6 plátků, 2½ plátku" — a fraction always takes the
// genitive singular. A unit not listed here keeps its label as is.
const UNIT_FORMS: Record<string, [string, string, string, string]> = {
  lžíce: ["lžíce", "lžíce", "lžic", "lžíce"],
  dlaň: ["dlaň", "dlaně", "dlaní", "dlaně"],
  kus: ["kus", "kusy", "kusů", "kusu"],
  plátek: ["plátek", "plátky", "plátků", "plátku"],
  kelímek: ["kelímek", "kelímky", "kelímků", "kelímku"],
  sklenice: ["sklenice", "sklenice", "sklenic", "sklenice"],
  hrst: ["hrst", "hrsti", "hrstí", "hrsti"],
  bílek: ["bílek", "bílky", "bílků", "bílku"],
  konzerva: ["konzerva", "konzervy", "konzerv", "konzervy"],
  balení: ["balení", "balení", "balení", "balení"],
};

// The unit label in the right form for this many units: only its first
// word changes, the rest ("(syrové)", "nastrouhaného") stays.
export function inflectHouseholdUnit(unitLabel: string, grams: number, unitGrams: number): string {
  const [word, ...rest] = unitLabel.split(" ");
  const forms = UNIT_FORMS[word];
  if (!forms || unitGrams <= 0) return unitLabel;
  const quarters = Math.round((grams / unitGrams) * 4);
  const whole = Math.floor(quarters / 4);
  const form =
    quarters % 4 !== 0 ? forms[3] : whole === 1 ? forms[0] : whole >= 2 && whole <= 4 ? forms[1] : forms[2];
  return [form, ...rest].join(" ");
}

// The full "1¼ lžíce" note — what actually gets written into a food item's
// portion_note (see FoodItemRow's live sync and autoFillMealTargetMacro/
// autoFillTuky/saveNutritionMealTargets server-side). null for foods with
// no household unit assigned (the three blended fruit-category rows).
export function formatHouseholdPortionNote(
  grams: number,
  unitLabel: string | null,
  unitGrams: number | null
): string | null {
  if (!unitLabel || unitGrams == null) return null;
  const count = formatHouseholdUnitCount(grams, unitGrams);
  return count ? `${count} ${inflectHouseholdUnit(unitLabel, grams, unitGrams)}` : null;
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

export type SeedCatalogFood = {
  id: string;
  macro: string;
  name: string;
  energyKcalPer100g: number | null;
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
  householdUnitLabel: string | null;
  householdUnitGrams: number | null;
};

export type SeedFoodItemRow = {
  foodId: string;
  score: number | null;
  portionNote: string | null;
  grams: number;
  energyKcal: number;
  sortOrder: number;
};

function averageKcal(rows: { energyKcal: number }[]): number {
  const withKcal = rows.filter((row) => row.energyKcal > 0);
  if (withKcal.length === 0) return 0;
  return withKcal.reduce((sum, row) => sum + row.energyKcal, 0) / withKcal.length;
}

// Computes the "freshly seeded" exchange-list rows for a meal target from
// its own macro targets and the current food catalog — the same math
// whether this is a brand-new meal target (saveNutritionMealTargets) or a
// later catch-up for foods the shared catalog grew after this meal target
// was first created (backfillMissingMealFoodItems). Callers that only want
// some of the catalog (e.g. just the still-missing foods) filter the
// returned rows by foodId afterward — the tier-average math behind Tuky's
// two lists still needs the FULL catalog passed in to come out right.
export function computeMealSeedFoodItemRows({
  carbG,
  proteinG,
  fatG,
  requiredScore,
  foods,
  mealType,
}: {
  carbG: number;
  proteinG: number;
  fatG: number;
  requiredScore: number | null;
  foods: SeedCatalogFood[];
  // Snídaně trims MEAT_NAMES_EXCLUDED_FROM_SNIDANE out of its Bílkoviny
  // exchange list (see that constant) — every other meal type, and every
  // other macro, keeps the full catalog. Optional only for callers that
  // don't have a meal type to hand (falls back to the untrimmed list).
  mealType?: string;
}): SeedFoodItemRow[] {
  const sacharidyFoods = foods.filter((food) => food.macro === "Sacharidy");
  const bilkovinyFoods = foods
    .filter((food) => food.macro === "Bílkoviny")
    .filter((food) => mealType !== "Snídaně" || !isMeatExcludedFromSnidane(food.name));
  const tukyFoods = foods.filter((food) => food.macro === "Tuky");

  // Bílkoviny's real target nets out the protein this meal's Sacharidy
  // foods already deliver for free — see adjustedProteinTargetG.
  const netProteinTargetG = adjustedProteinTargetG(proteinG, carbG) ?? proteinG;

  // Sacharidy/Bílkoviny always compute as "1 food = 100 % of target" (the
  // exchange-list model) — score AND requiredScore are hardcoded to 1 for
  // that math only, never persisted.
  function exchangeRow(
    food: SeedCatalogFood,
    mealMacroTargetG: number,
    density: number | null
  ): { grams: number; energyKcal: number } {
    if (
      requiredScore == null ||
      food.energyKcalPer100g == null ||
      density == null ||
      density <= 0
    ) {
      return { grams: 0, energyKcal: 0 };
    }
    return suggestFoodPortion({
      macroDensityPer100g: density,
      energyKcalPer100g: food.energyKcalPer100g,
      mealMacroTargetG,
      requiredScore: 1,
      score: 1,
    });
  }

  const sacharidyRows = sacharidyFoods.map((food) => ({
    food,
    ...exchangeRow(food, carbG, food.carbG),
  }));
  const bilkovinyRows = bilkovinyFoods.map((food) => ({
    food,
    ...exchangeRow(food, netProteinTargetG, food.proteinG),
  }));

  const sachSeedTier = (row: (typeof sacharidyRows)[number]) =>
    row.food.energyKcalPer100g != null && row.food.carbG != null
      ? effectiveSacharidyTier({
          name: row.food.name,
          energyKcalPer100g: row.food.energyKcalPer100g,
          carbGPer100g: row.food.carbG,
        })
      : null;
  const bilkSeedTier = (row: (typeof bilkovinyRows)[number]) =>
    row.food.energyKcalPer100g != null && row.food.proteinG != null
      ? effectiveBilkovinyTier({
          name: row.food.name,
          energyKcalPer100g: row.food.energyKcalPer100g,
          proteinGPer100g: row.food.proteinG,
        })
      : null;

  const sacharidyTierKcal: Record<1 | 2, number> = {
    1: averageKcal(sacharidyRows.filter((row) => sachSeedTier(row) === 1)),
    2: averageKcal(sacharidyRows.filter((row) => sachSeedTier(row) === 2)),
  };
  const bilkovinyTierKcal: Record<1 | 2 | 3, number> = {
    1: averageKcal(bilkovinyRows.filter((row) => bilkSeedTier(row) === 1)),
    2: averageKcal(bilkovinyRows.filter((row) => bilkSeedTier(row) === 2)),
    3: averageKcal(bilkovinyRows.filter((row) => bilkSeedTier(row) === 3)),
  };

  const mealKcal = proteinG * 4 + carbG * 4 + fatG * 9;
  const seedRequiredScore = requiredScore ?? DEFAULT_REQUIRED_SCORE;
  const tukySkore1Kcal = tukyPointsTargetKcal({
    points: 1,
    requiredScore: seedRequiredScore,
    mealKcal,
    sachTierAvg: sacharidyTierKcal,
    bilkTierAvg: bilkovinyTierKcal,
  });
  const tukySkore2Kcal = tukyPointsTargetKcal({
    points: 2,
    requiredScore: seedRequiredScore,
    mealKcal,
    sachTierAvg: sacharidyTierKcal,
    bilkTierAvg: bilkovinyTierKcal,
  });

  const rows: SeedFoodItemRow[] = [];
  let sortOrder = 0;
  for (const row of [...sacharidyRows, ...bilkovinyRows]) {
    rows.push({
      foodId: row.food.id,
      score: null,
      portionNote: formatHouseholdPortionNote(
        row.grams,
        row.food.householdUnitLabel,
        row.food.householdUnitGrams
      ),
      grams: row.grams,
      energyKcal: row.energyKcal,
      sortOrder: sortOrder++,
    });
  }
  for (const food of tukyFoods) {
    // Two rows per food — skóre 1 and skóre 2 lists, see autoFillTuky —
    // both blank until requiredScore lets them be computed now.
    const list1 =
      requiredScore != null && food.energyKcalPer100g != null
        ? suggestFoodPortionForEnergy(tukySkore1Kcal, food.energyKcalPer100g)
        : { grams: 0, energyKcal: 0 };
    const list2 =
      requiredScore != null && food.energyKcalPer100g != null
        ? suggestFoodPortionForEnergy(tukySkore2Kcal, food.energyKcalPer100g)
        : { grams: 0, energyKcal: 0 };
    rows.push({
      foodId: food.id,
      score: 1,
      portionNote: formatHouseholdPortionNote(
        list1.grams,
        food.householdUnitLabel,
        food.householdUnitGrams
      ),
      grams: list1.grams,
      energyKcal: list1.energyKcal,
      sortOrder: sortOrder++,
    });
    rows.push({
      foodId: food.id,
      score: 2,
      portionNote: formatHouseholdPortionNote(
        list2.grams,
        food.householdUnitLabel,
        food.householdUnitGrams
      ),
      grams: list2.grams,
      energyKcal: list2.energyKcal,
      sortOrder: sortOrder++,
    });
  }
  return rows;
}

// Mirrors MacroSection/FoodTable's own tierFor in the admin editor — a
// manual Skóre override (persisted on the row) always wins, otherwise it's
// derived live from the food's own per-100g density. "D" (doplněk) is
// stored as 0.
export function getFoodItemTier(
  item: { macro: string; name: string; score: number | null; foodId: string },
  foodsById: Map<string, Pick<NutritionFood, "energyKcalPer100g" | "carbGPer100g" | "proteinGPer100g">>
): number | "D" | null {
  if (item.score != null) return item.score === 0 ? "D" : item.score;
  if (item.macro === "Tuky") return null;
  const food = foodsById.get(item.foodId);
  if (!food || food.energyKcalPer100g == null) return null;
  if (item.macro === "Sacharidy" && food.carbGPer100g != null) {
    return effectiveSacharidyTier({
      name: item.name,
      energyKcalPer100g: food.energyKcalPer100g,
      carbGPer100g: food.carbGPer100g,
    });
  }
  if (item.macro === "Bílkoviny" && food.proteinGPer100g != null) {
    return effectiveBilkovinyTier({
      name: item.name,
      energyKcalPer100g: food.energyKcalPer100g,
      proteinGPer100g: food.proteinGPer100g,
    });
  }
  return null;
}
