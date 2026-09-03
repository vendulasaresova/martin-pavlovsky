import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { NutritionPlanView } from "@/components/client/nutrition-plan";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getNutritionPlan,
  getNutritionSubstitutions,
} from "@/lib/db/queries/nutrition";

export default async function ClientPlanPage({
  params,
}: PageProps<"/client/plan/[assignmentId]">) {
  await getCurrentClient();
  const { assignmentId } = await params;

  const data = await getNutritionPlan(assignmentId);
  if (!data) notFound();

  const substitutions = await getNutritionSubstitutions();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-8">
      <Link
        href="/client"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Přehled
      </Link>
      <NutritionPlanView
        assignmentId={assignmentId}
        plan={data.plan}
        mealTargets={data.mealTargets}
        foodItems={data.foodItems}
        substitutions={substitutions}
      />
    </div>
  );
}
