import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { MealComposer } from "@/components/client/meal-composer";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getNutritionPlan,
  getNutritionRecipes,
} from "@/lib/db/queries/nutrition";
import { MEAL_TYPE_ICON, mealTypeFromSlug } from "@/lib/nutrition-meal-slugs";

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

  const items = data.foodItems.filter(
    (item) => item.mealTargetId === target.id
  );
  const recipes = await getNutritionRecipes([mealType]);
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

      <div className="flex items-center gap-2">
        {Icon && <Icon className="size-6 shrink-0 text-muted-foreground" strokeWidth={1.75} />}
        <h1 className="text-3xl font-medium tracking-tight">{mealType}</h1>
        {target.requiredScore !== null && (
          <Badge variant="wine">skóre {target.requiredScore}</Badge>
        )}
      </div>
      <p className="-mt-4 text-sm text-muted-foreground">
        Vyber si po jedné surovině z každé kategorie, dokud nedosáhneš
        požadovaného skóre.
      </p>

      {items.length > 0 ? (
        <Card elevated>
          <CardContent>
            <MealComposer items={items} requiredScore={target.requiredScore} />
          </CardContent>
        </Card>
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
