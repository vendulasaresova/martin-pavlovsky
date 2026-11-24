import { notFound } from "next/navigation";

import { NutritionComingSoon } from "@/components/client/nutrition-coming-soon";
import { NutritionPlanView } from "@/components/client/nutrition-plan";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import { getNutritionConsultationStatus } from "@/lib/db/queries/client-dashboard";
import { getBookableServices } from "@/lib/db/queries/services";
import {
  getClientNutritionPlanAssignmentId,
  getNutritionPlan,
  getNutritionRecipes,
  getNutritionSubstitutions,
} from "@/lib/db/queries/nutrition";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function ClientPlanPage({
  params,
}: PageProps<"/client/plan/[assignmentId]">) {
  const client = await getCurrentClient();
  const { assignmentId } = await params;

  const data = await getNutritionPlan(assignmentId);
  if (!data) {
    // Paid for, but no published plan yet: the "připravuju" page the Výživa
    // tab leads to (see getClientNutritionPlanAssignmentId). Any other
    // assignment id is a 404 as before.
    if (assignmentId !== (await getClientNutritionPlanAssignmentId())) notFound();
    const [anamnesis, consultation, bookableServices] = await Promise.all([
      getMyAnamnesis(client.id),
      getNutritionConsultationStatus(client.id),
      getBookableServices(),
    ]);
    const konzultace = bookableServices.find((s) => s.slug === "kontrolni-konzultace");
    return (
      <PageContainer>
        <NutritionComingSoon
          intakeDone={!!anamnesis?.submittedByClientAt}
          consultation={consultation}
          consultationService={
            konzultace
              ? {
                  id: konzultace.id,
                  name: konzultace.name,
                  priceCents: konzultace.priceCents,
                  currency: "CZK",
                  durationMinutes: konzultace.durationMinutes,
                }
              : null
          }
        />
      </PageContainer>
    );
  }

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
