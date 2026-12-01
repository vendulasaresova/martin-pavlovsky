import { notFound } from "next/navigation";
import { Printer } from "lucide-react";

import { MealBuilderSheet } from "@/components/client/meal-builder-sheet";
import { MealFoodsTable } from "@/components/client/meal-foods-table";
import { Badge } from "@/design-system/atoms/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/design-system/molecules/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { backfillMissingMealFoodItems } from "@/lib/db/mutations/nutrition";
import {
  getLibraryRecipes,
  getNutritionFoods,
  getNutritionPlan,
  getNutritionRecipes,
} from "@/lib/db/queries/nutrition";
import { MEAL_TYPE_ICON, mealTypeFromSlug } from "@/lib/nutrition-meal-slugs";
import { DEFAULT_REQUIRED_SCORE, mealMacroTargetGrams } from "@/lib/nutrition-autofill";
import { BackLink } from "@/design-system/atoms/back-link";
import { LinkButton } from "@/design-system/atoms/link-button";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { SectionHeader } from "@/design-system/molecules/section-header";
import { recipeForClient, type ClientRecipe } from "@/lib/recipe-library";
import { PageContainer } from "@/design-system/layout/page-container";
import { EmptyState } from "@/design-system/molecules/empty-state";

export default async function ClientMealPage({
  params,
}: PageProps<"/client/plan/[assignmentId]/[mealSlug]">) {
  await getCurrentClient();
  const { assignmentId, mealSlug } = await params;

  const mealType = mealTypeFromSlug(mealSlug);
  if (!mealType) notFound();

  const data = await getNutritionPlan(assignmentId);
  if (!data) notFound();

  const target = data.mealTargets.find((t) => t.mealType === mealType);
  if (!target) notFound();

  // Keeps this meal's reference table complete even if the shared catalog
  // grew after it was first seeded (see backfillMissingMealFoodItems) —
  // cheap no-op once it's already caught up, so safe to run on every visit.
  await backfillMissingMealFoodItems({
    mealTargetId: target.id,
    assignmentId,
    carbG: target.carbG ?? mealMacroTargetGrams("Sacharidy", data.plan, target.pctOfDaily),
    proteinG: target.proteinG ?? mealMacroTargetGrams("Bílkoviny", data.plan, target.pctOfDaily),
    fatG: target.fatG ?? mealMacroTargetGrams("Tuky", data.plan, target.pctOfDaily),
    requiredScore: target.requiredScore ?? DEFAULT_REQUIRED_SCORE,
    mealType,
  });

  const [freshData, foods, recipes, libraryRecipes] = await Promise.all([
    getNutritionPlan(assignmentId).then((d) => d ?? data),
    getNutritionFoods(),
    getNutritionRecipes([mealType]),
    getLibraryRecipes(mealType),
  ]);
  const items = freshData.foodItems.filter(
    (item) => item.mealTargetId === target.id
  );
  const Icon = MEAL_TYPE_ICON[mealType];
  const requiredScore = target.requiredScore ?? DEFAULT_REQUIRED_SCORE;

  // Recepty from the shared library that fit this client's jídlo, with
  // their own grams (see recipeForClient).
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  const clientRecipes = libraryRecipes
    .map((recipe) => recipeForClient(recipe, items, foodsById, requiredScore))
    .filter((recipe): recipe is ClientRecipe => recipe !== null);

  return (
    <PageContainer>
      <BackLink href={`/client/plan/${assignmentId}`}>Výživový plán</BackLink>

      <div className="flex flex-wrap items-center gap-2">
        {Icon && <Icon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.75} />}
        <h1 className="text-h1">{mealType}</h1>
        {target.requiredScore !== null && (
          <Badge variant="outline">skóre {target.requiredScore}</Badge>
        )}
        {/* Secondary on the left, primary on the right. */}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {/* Same destination as the overview's own print link — the
              printed document is always the whole plan (see
              nutrition-plan-print.tsx), not just this one chod, so there's
              nothing meal-specific to generate here. */}
          <LinkButton href={`/client/plan/${assignmentId}/tisk`} newTab variant="outline">
            <Printer />
            Vytisknout / PDF
          </LinkButton>
          {/* "Přidat vlastní recept" opens a panel over the page; the tables stay as they are. */}
          {items.length > 0 && (
            <MealBuilderSheet
              assignmentId={assignmentId}
              mealType={mealType}
              requiredScore={requiredScore}
              mealKcal={Math.round((freshData.plan.dailyKcal * target.pctOfDaily) / 100)}
              items={items}
              foods={foods}
            />
          )}
        </div>
      </div>

      {items.length > 0 ? (
        <MealFoodsTable assignmentId={assignmentId} items={items} foods={foods} />
      ) : (
        <EmptyState variant="pending" title={`${mealType} připravuju`}>
          Až bude hotová, najdeš tady suroviny a porce pro tohle jídlo.
        </EmptyState>
      )}

      {/* Recepty from the shared library when some fit this client; the old
          text-only "Příklady jídel" until then. */}
      {clientRecipes.length > 0 ? (
        <section className="flex flex-col gap-3">
          <SectionHeader title="Recepty" />
          <ItemList>
            {clientRecipes.map((recipe) => (
              <ListItem
                key={recipe.id}
                href={`/client/plan/${assignmentId}/recepty/${recipe.id}?jidlo=${mealSlug}`}
                title={recipe.title}
                meta={
                  recipe.clientId && (
                    <Badge variant="muted" className="font-normal">
                      Tvůj recept
                    </Badge>
                  )
                }
                description={`${recipe.minutes} min · ${recipe.totalKcal} kcal`}
              />
            ))}
          </ItemList>
        </section>
      ) : (
        recipes.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-h4 text-muted-foreground">
            Příklady jídel
          </h2>
          <div className="flex flex-col gap-3">
            {recipes.map((recipe) => (
              <Card key={recipe.id}>
                <CardHeader>
                  <CardTitle className="text-base">{recipe.name}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {recipe.description}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )
      )}
    </PageContainer>
  );
}
