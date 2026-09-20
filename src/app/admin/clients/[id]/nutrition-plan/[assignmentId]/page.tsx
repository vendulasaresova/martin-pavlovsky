import { differenceInYears } from "date-fns";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { deleteNutritionPlan } from "@/app/admin/clients/[id]/nutrition-plan/[assignmentId]/actions";
import type { MacroCalculatorPrefill } from "@/components/admin/macro-calculator";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { NutritionPlanEditor } from "@/components/admin/nutrition-plan-editor";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getClientAnamnesis } from "@/lib/db/queries/anamnesis";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import {
  getNutritionFoods,
  getNutritionPlanDetail,
  getNutritionPlanMacroHistory,
  getNutritionRecipes,
} from "@/lib/db/queries/nutrition";

export default async function NutritionPlanEditorPage({
  params,
}: PageProps<"/admin/clients/[id]/nutrition-plan/[assignmentId]">) {
  await getCurrentProvider();
  const { id, assignmentId } = await params;

  const [plan, foods, macroHistory, inbodyMeasurements, anamnesis] = await Promise.all([
    getNutritionPlanDetail(assignmentId),
    getNutritionFoods(),
    getNutritionPlanMacroHistory(assignmentId),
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
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <Link
        href={`/admin/clients/${id}?tab=vyziva`}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Zpět na klienta
      </Link>

      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-2xl font-medium tracking-tight">
          {plan.title}
        </h1>
        <DeleteIconButton
          label="Smazat plán"
          confirmMessage="Smazat celý tento výživový plán, včetně jídel a potravin?"
          onDelete={deleteNutritionPlan.bind(null, assignmentId)}
        />
      </div>

      <NutritionPlanEditor
        assignmentId={assignmentId}
        plan={plan}
        foods={foods}
        recipes={recipes}
        macroHistory={macroHistory}
        weightKg={weightKg}
        ffmKg={ffmKg}
        macroPrefill={macroPrefill}
        desiredMealTypes={anamnesis?.desiredMealTypes ?? []}
      />
    </div>
  );
}
