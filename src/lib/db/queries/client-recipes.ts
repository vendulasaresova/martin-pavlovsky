import {
  getLibraryRecipes,
  getMyRecipeFavorites,
  getNutritionFoods,
  getNutritionPlan,
} from "@/lib/db/queries/nutrition";
import { DEFAULT_REQUIRED_SCORE } from "@/lib/nutrition-autofill";
import { MEAL_ORDER, MEAL_TYPE_TO_SLUG } from "@/lib/nutrition-meal-slugs";
import { recipeForClient, type ClientRecipe } from "@/lib/recipe-library";

export type MealRecipes = { mealType: string; slug: string; recipes: (ClientRecipe & { favorite: boolean })[] };

// Every library recipe that fits this client, per jídlo of their plan (in
// the day's order), with their own grams (recipeForClient) and whether
// they saved it (the heart). Null when the client can't see the plan.
export async function getClientRecipesByMeal(assignmentId: string): Promise<MealRecipes[] | null> {
  const data = await getNutritionPlan(assignmentId);
  if (!data) return null;

  const [foods, favorites, library] = await Promise.all([
    getNutritionFoods(),
    getMyRecipeFavorites(),
    getLibraryRecipes(),
  ]);
  const foodsById = new Map(foods.map((food) => [food.id, food]));

  return [...data.mealTargets]
    .sort((a, b) => MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType))
    .map((target) => {
      const items = data.foodItems.filter((item) => item.mealTargetId === target.id);
      const recipes = library
        .filter((recipe) => recipe.mealTypes.includes(target.mealType))
        .map((recipe) =>
          recipeForClient(recipe, items, foodsById, target.requiredScore ?? DEFAULT_REQUIRED_SCORE)
        )
        .filter((recipe): recipe is ClientRecipe => recipe !== null)
        .map((recipe) => ({ ...recipe, favorite: favorites.has(recipe.id) }))
        // The client's own recipes first.
        .sort((a, b) => Number(b.clientId !== null) - Number(a.clientId !== null));
      return { mealType: target.mealType, slug: MEAL_TYPE_TO_SLUG[target.mealType], recipes };
    });
}
