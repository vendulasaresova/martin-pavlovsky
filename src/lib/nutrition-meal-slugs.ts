import { Apple, Coffee, Salad, Soup, UtensilsCrossed, type LucideIcon } from "lucide-react";

export const MEAL_ORDER = [
  "Snídaně",
  "Obědy",
  "Studené večeře",
  "Teplé večeře",
  "Svačiny",
];

export const MEAL_TYPE_ICON: Record<string, LucideIcon> = {
  Snídaně: Coffee,
  Obědy: UtensilsCrossed,
  "Studené večeře": Salad,
  "Teplé večeře": Soup,
  Svačiny: Apple,
};

export const MEAL_TYPE_TO_SLUG: Record<string, string> = {
  Snídaně: "snidane",
  Obědy: "obedy",
  "Studené večeře": "studene-vecere",
  "Teplé večeře": "teple-vecere",
  Svačiny: "svaciny",
};

const SLUG_TO_MEAL_TYPE = Object.fromEntries(
  Object.entries(MEAL_TYPE_TO_SLUG).map(([mealType, slug]) => [slug, mealType])
);

export function mealTypeFromSlug(slug: string): string | null {
  return SLUG_TO_MEAL_TYPE[slug] ?? null;
}
