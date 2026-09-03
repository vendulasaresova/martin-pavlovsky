import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { MacroSplitRing } from "@/components/nutrition-macro-ring";
import { MEAL_ORDER, MEAL_TYPE_ICON, MEAL_TYPE_TO_SLUG } from "@/lib/nutrition-meal-slugs";
import type { NutritionPlanMealTarget } from "@/lib/db/queries/nutrition";

export type FoodItem = {
  id: string;
  mealTargetId: string;
  macro: string;
  name: string;
  score: number | null;
  portionNote: string | null;
  grams: number;
  energyKcal: number;
};

export type Recipe = {
  id: string;
  mealType: string;
  name: string;
  description: string;
};

type Substitution = {
  id: string;
  ingredientName: string;
  changeNote: string;
  weightBeforeG: number;
  weightAfterG: number;
};

export function NutritionPlanView({
  assignmentId,
  plan,
  mealTargets,
  foodItems,
  substitutions,
}: {
  assignmentId: string;
  plan: {
    title: string;
    subtitle: string | null;
    dailyKcal: number;
    proteinG: number;
    carbG: number;
    fatG: number;
  };
  mealTargets: NutritionPlanMealTarget[];
  foodItems: FoodItem[];
  substitutions: Substitution[];
}) {
  const sortedTargets = [...mealTargets].sort(
    (a, b) => MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType)
  );
  const itemCountByTarget = new Map<string, number>();
  for (const item of foodItems) {
    itemCountByTarget.set(
      item.mealTargetId,
      (itemCountByTarget.get(item.mealTargetId) ?? 0) + 1
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground">{plan.title}</h2>
        {plan.subtitle && (
          <p className="text-muted-foreground">{plan.subtitle}</p>
        )}
      </div>

      <Card elevated>
        <CardHeader>
          <CardTitle>Denní příjem</CardTitle>
        </CardHeader>
        <CardContent>
          <MacroSplitRing
            dailyKcal={plan.dailyKcal}
            proteinG={plan.proteinG}
            carbG={plan.carbG}
            fatG={plan.fatG}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">Jídla dne</h3>
        {sortedTargets.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Rozpis jednotlivých jídel se připravuje.
          </p>
        )}
        <div className="flex flex-col gap-2">
          {sortedTargets.map((target) => {
            const hasItems = (itemCountByTarget.get(target.id) ?? 0) > 0;
            const mealKcal = Math.round((plan.dailyKcal * target.pctOfDaily) / 100);
            const Icon = MEAL_TYPE_ICON[target.mealType];
            return (
              <Link
                key={target.id}
                href={`/client/plan/${assignmentId}/${MEAL_TYPE_TO_SLUG[target.mealType]}`}
              >
                <Card elevated interactive>
                  <CardContent className="flex items-center gap-3">
                    {Icon && (
                      <Icon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                    )}
                    <div className="flex flex-1 flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">{target.mealType}</span>
                        <span className="text-sm font-medium tabular-nums text-foreground">
                          {mealKcal} kcal
                        </span>
                      </div>
                      <Progress value={target.pctOfDaily} className="h-1.5" />
                      {!hasItems && (
                        <span className="text-xs text-muted-foreground">
                          obsah se připravuje
                        </span>
                      )}
                    </div>
                    {target.requiredScore !== null && (
                      <Badge variant="wine">
                        skóre {target.requiredScore}
                      </Badge>
                    )}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {substitutions.length > 0 && (
        <Accordion>
          <AccordionItem value="substitutions">
            <AccordionTrigger>Úprava surovin</AccordionTrigger>
            <AccordionPanel>
              <div className="flex flex-col gap-3">
                {substitutions.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-foreground">
                        {sub.ingredientName}
                      </span>
                      <span className="text-xs text-muted-foreground">{sub.changeNote}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs tabular-nums text-muted-foreground">
                      <span>{sub.weightBeforeG} g</span>
                      <ArrowRight className="size-3" />
                      <span>{sub.weightAfterG} g</span>
                    </div>
                  </div>
                ))}
              </div>
            </AccordionPanel>
          </AccordionItem>
        </Accordion>
      )}
    </div>
  );
}
