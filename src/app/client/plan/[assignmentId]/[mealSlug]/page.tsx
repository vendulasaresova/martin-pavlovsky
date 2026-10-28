import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";

import { MealFoodsTable } from "@/components/client/meal-foods-table";
import { NutritionPlanHelp } from "@/components/client/nutrition-plan-help";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { backfillMissingMealFoodItems } from "@/lib/db/mutations/nutrition";
import {
  getNutritionFoods,
  getNutritionPlan,
  getNutritionRecipes,
} from "@/lib/db/queries/nutrition";
import { MEAL_TYPE_ICON, mealTypeFromSlug } from "@/lib/nutrition-meal-slugs";
import { DEFAULT_REQUIRED_SCORE, mealMacroTargetGrams } from "@/lib/nutrition-autofill";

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

  const [freshData, foods, recipes] = await Promise.all([
    getNutritionPlan(assignmentId).then((d) => d ?? data),
    getNutritionFoods(),
    getNutritionRecipes([mealType]),
  ]);
  const items = freshData.foodItems.filter(
    (item) => item.mealTargetId === target.id
  );
  const Icon = MEAL_TYPE_ICON[mealType];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-8">
      <Link
        href={`/client/plan/${assignmentId}`}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Výživový plán
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        {Icon && <Icon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.75} />}
        <h1 className="text-3xl font-medium tracking-tight">{mealType}</h1>
        {target.requiredScore !== null && (
          <Badge variant="outline">skóre {target.requiredScore}</Badge>
        )}
        <div className="ml-auto flex items-center gap-4">
          {/* Same destination as the overview's own print link — the
              printed document is always the whole plan (see
              nutrition-plan-print.tsx), not just this one chod, so there's
              nothing meal-specific to generate here. */}
          <Link
            href={`/client/plan/${assignmentId}/tisk`}
            target="_blank"
            className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground underline decoration-dotted hover:text-foreground"
          >
            <Printer className="size-4" strokeWidth={1.75} />
            Vytisknout / PDF
          </Link>
          <NutritionPlanHelp />
        </div>
      </div>

      {items.length > 0 ? (
        <MealFoodsTable assignmentId={assignmentId} items={items} foods={foods} />
      ) : (
        <Card elevated>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Tahle část plánu se ještě připravuje.
          </CardContent>
        </Card>
      )}

      {recipes.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Příklady jídel
          </h2>
          <div className="flex flex-col gap-3">
            {recipes.map((recipe) => (
              <Card key={recipe.id} elevated>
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
      )}
    </div>
  );
}
