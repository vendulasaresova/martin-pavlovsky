import { notFound } from "next/navigation";

import { NutritionPlanPrint } from "@/components/client/nutrition-plan-print";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getNutritionFoods, getNutritionPlan, getNutritionRecipes } from "@/lib/db/queries/nutrition";
import { MEAL_ORDER } from "@/lib/nutrition-meal-slugs";

export default async function NutritionPlanPrintPage({
  params,
}: PageProps<"/client/plan/[assignmentId]/tisk">) {
  await getCurrentClient();
  const { assignmentId } = await params;

  const data = await getNutritionPlan(assignmentId);
  if (!data) notFound();

  const mealTypes = [...new Set(data.mealTargets.map((t) => t.mealType))].sort(
    (a, b) => MEAL_ORDER.indexOf(a) - MEAL_ORDER.indexOf(b)
  );

  const [foods, recipes] = await Promise.all([
    getNutritionFoods(),
    getNutritionRecipes(mealTypes),
  ]);

  return (
    <NutritionPlanPrint
      assignmentId={assignmentId}
      plan={data.plan}
      mealTargets={data.mealTargets}
      foodItems={data.foodItems}
      foods={foods}
      recipes={recipes}
    />
  );
}
