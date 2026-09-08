import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { deleteNutritionPlan } from "@/app/admin/clients/[id]/nutrition-plan/[assignmentId]/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { NutritionPlanEditor } from "@/components/admin/nutrition-plan-editor";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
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

  const [plan, foods, macroHistory] = await Promise.all([
    getNutritionPlanDetail(assignmentId),
    getNutritionFoods(),
    getNutritionPlanMacroHistory(assignmentId),
  ]);
  if (!plan) notFound();

  const mealTypes = [...new Set(plan.mealTargets.map((target) => target.mealType))];
  const recipes = await getNutritionRecipes(mealTypes);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Link
        href={`/admin/clients/${id}`}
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
      />
    </div>
  );
}
