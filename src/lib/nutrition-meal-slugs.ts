import {
  Apple,
  Coffee,
  Cookie,
  Moon,
  Soup,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

// Single source of truth for the 6 daily meal slots — used for the
// training-plan's own meal targets (AddMealsWizard), the intake
// questionnaire's meal-related checkboxes (mealTypesPerDay,
// desiredMealTypes), and the admin anamnesis review form. One list only:
// nothing else in the app keys recipes/foods by a separate meal-type
// vocabulary — a recipe always inherits its mealType from whichever meal
// target it was added under (see createNutritionRecipe), so there's no
// second consumer to keep in sync.
export const MEAL_ORDER = [
  "Snídaně",
  "Dopolední svačina",
  "Oběd",
  "Odpolední svačina",
  "Večeře",
  "Druhá večeře",
];

export const MEAL_TYPE_ICON: Record<string, LucideIcon> = {
  Snídaně: Coffee,
  "Dopolední svačina": Apple,
  Oběd: UtensilsCrossed,
  "Odpolední svačina": Cookie,
  Večeře: Soup,
  "Druhá večeře": Moon,
};

export const MEAL_TYPE_TO_SLUG: Record<string, string> = {
  Snídaně: "snidane",
  "Dopolední svačina": "dopoledni-svacina",
  Oběd: "obed",
  "Odpolední svačina": "odpoledni-svacina",
  Večeře: "vecere",
  "Druhá večeře": "druha-vecere",
};

const SLUG_TO_MEAL_TYPE = Object.fromEntries(
  Object.entries(MEAL_TYPE_TO_SLUG).map(([mealType, slug]) => [slug, mealType])
);

export function mealTypeFromSlug(slug: string): string | null {
  return SLUG_TO_MEAL_TYPE[slug] ?? null;
}
