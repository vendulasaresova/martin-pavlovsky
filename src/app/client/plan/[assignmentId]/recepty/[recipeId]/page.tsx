import { notFound } from "next/navigation";

import { RecipeListItem } from "@/components/client/recipe-list-item";
import { RecipeView } from "@/components/client/recipe-view";
import { BackLink } from "@/design-system/atoms/back-link";
import { PrintButton } from "@/design-system/atoms/print-button";
import { SectionHeader } from "@/design-system/molecules/section-header";
import { PageContainer } from "@/design-system/layout/page-container";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getClientRecipesByMeal } from "@/lib/db/queries/client-recipes";

// One recipe as a recipe card (RecipeView) with this client's amounts.
// ?jidlo= picks which jídlo's grams (a recipe can fit several); without it,
// the first jídlo it fits.
export default async function ClientRecipePage({
  params,
  searchParams,
}: PageProps<"/client/plan/[assignmentId]/recepty/[recipeId]">) {
  await getCurrentClient();
  const { assignmentId, recipeId } = await params;
  const { jidlo } = await searchParams;
  const meals = await getClientRecipesByMeal(assignmentId);
  if (!meals) notFound();

  const fitting = meals.filter((meal) => meal.recipes.some((recipe) => recipe.id === recipeId));
  const meal = fitting.find((m) => m.slug === jidlo) ?? fitting[0];
  const recipe = meal?.recipes.find((r) => r.id === recipeId);
  if (!meal || !recipe) notFound();

  // "Podobné recepty": other recipes for the same jídlo that share the most
  // with this one (the same foods count double, the same druh once).
  const foodIds = new Set(recipe.items.map((item) => item.foodId));
  const groups = new Set(recipe.items.map((item) => item.foodGroup).filter(Boolean));
  const similar = meal.recipes
    .filter((other) => other.id !== recipe.id)
    .map((other) => ({
      other,
      score: other.items.reduce(
        (sum, item) => sum + (foodIds.has(item.foodId) ? 2 : groups.has(item.foodGroup) ? 1 : 0),
        0
      ),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ other }) => other);

  return (
    <PageContainer>
      <div className="flex items-center justify-between gap-3 print:hidden">
        <BackLink href={`/client/plan/${assignmentId}/recepty`}>Recepty</BackLink>
        <PrintButton size="sm" variant="ghost" />
      </div>
      <RecipeView recipe={recipe} assignmentId={assignmentId} />
      {similar.length > 0 && (
        <section className="flex flex-col gap-3 print:hidden">
          <SectionHeader title="Podobné recepty" />
          <div className="flex flex-col gap-2">
            {similar.map((other) => (
              <RecipeListItem
                key={other.id}
                recipe={other}
                mealType={meal.mealType}
                href={`/client/plan/${assignmentId}/recepty/${other.id}?jidlo=${meal.slug}`}
              />
            ))}
          </div>
        </section>
      )}
    </PageContainer>
  );
}
