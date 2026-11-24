import { differenceInYears } from "date-fns";
import { notFound } from "next/navigation";

import {
  deleteNutritionPlan,
  publishNutritionPlan,
} from "@/app/admin/clients/[id]/nutrition-plan/[planId]/actions";
import type { MacroCalculatorPrefill } from "@/components/admin/macro-calculator";
import { DeleteIconButton } from "@/design-system/molecules/delete-icon-button";
import { NutritionPlanEditor } from "@/components/admin/nutrition-plan-editor";
import { PublishPlanButton } from "@/components/admin/publish-plan-button";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getClientAnamnesis } from "@/lib/db/queries/anamnesis";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import {
  getNutritionFoods,
  getNutritionPlanDetail,
  getNutritionRecipes,
} from "@/lib/db/queries/nutrition";
import { BackLink } from "@/design-system/atoms/back-link";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function NutritionPlanEditorPage({
  params,
}: PageProps<"/admin/clients/[id]/nutrition-plan/[planId]">) {
  await getCurrentProvider();
  const { id, planId } = await params;

  const [plan, foods, inbodyMeasurements, anamnesis] = await Promise.all([
    getNutritionPlanDetail(planId),
    getNutritionFoods(),
    getClientInbodyMeasurements(id),
    getClientAnamnesis(id),
  ]);
  if (!plan) notFound();

  // Feeds the "upravit denní cíle" drawer — both the macro table's g/kg
  // columns and (via macroPrefill) the full CEP calculator, seeded from the
  // client's current measurement data rather than any historical inputs
  // (nutrition_plans only ever persists the final dailyKcal/macro numbers).
  const latestInbody = inbodyMeasurements.at(-1) ?? null;
  const weightKg = latestInbody?.weightKg ?? null;
  const ffmKg = latestInbody ? latestInbody.weightKg - latestInbody.fatMassKg : null;
  const macroPrefill: MacroCalculatorPrefill | null = anamnesis
    ? {
        weightKg: anamnesis.currentWeightKg,
        heightCm: anamnesis.heightCm,
        age: anamnesis.birthDate
          ? differenceInYears(new Date(), new Date(anamnesis.birthDate))
          : null,
        sex: anamnesis.sex,
        ffmKg,
      }
    : null;

  const mealTypes = [...new Set(plan.mealTargets.map((target) => target.mealType))];
  const recipes = await getNutritionRecipes(mealTypes);

  return (
    <PageContainer>
      <BackLink href={`/admin/clients/${id}?tab=vyziva`}>Zpět na klienta</BackLink>

      <div className="flex items-center gap-2">
        <h1 className="text-h1 flex-1">
          {plan.title}
        </h1>
        <PublishPlanButton
          publishedAt={plan.publishedAt}
          where="v záložce Výživa"
          publish={publishNutritionPlan.bind(null, planId)}
        />
        <DeleteIconButton
          label="Smazat plán"
          confirmMessage="Smazat celý tento výživový plán, včetně jídel a potravin?"
          onDelete={deleteNutritionPlan.bind(null, planId)}
        />
      </div>

      <NutritionPlanEditor
        planId={planId}
        plan={plan}
        foods={foods}
        recipes={recipes}
        weightKg={weightKg}
        ffmKg={ffmKg}
        macroPrefill={macroPrefill}
        desiredMealTypes={anamnesis?.desiredMealTypes ?? []}
      />
    </PageContainer>
  );
}
