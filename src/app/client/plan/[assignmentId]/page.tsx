import { notFound } from "next/navigation";

import { NutritionPlanView } from "@/components/client/nutrition-plan";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getNutritionPlan,
  getNutritionRecipes,
  getNutritionSubstitutions,
} from "@/lib/db/queries/nutrition";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function ClientPlanPage({
  params,
}: PageProps<"/client/plan/[assignmentId]">) {
  await getCurrentClient();
  const { assignmentId } = await params;

  const data = await getNutritionPlan(assignmentId);
  if (!data) notFound();

  const mealTypes = [...new Set(data.mealTargets.map((target) => target.mealType))];
  const [substitutions, recipes] = await Promise.all([
    getNutritionSubstitutions(),
    getNutritionRecipes(mealTypes),
  ]);

  return (
    <PageContainer>
      <NutritionPlanView
        assignmentId={assignmentId}
        plan={data.plan}
        mealTargets={data.mealTargets}
        foodItems={data.foodItems}
        recipes={recipes}
        substitutions={substitutions}
      />
    </PageContainer>
  );
}
