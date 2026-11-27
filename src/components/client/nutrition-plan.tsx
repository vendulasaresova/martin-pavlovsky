import Link from "next/link";
import { ArrowRight, BookOpen, Printer } from "lucide-react";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/design-system/molecules/accordion";
import { Badge } from "@/design-system/atoms/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/design-system/molecules/card";
import { MACRO_ICON } from "@/lib/nutrition-macro-icons";
import { NutritionGuideEntry } from "@/components/client/nutrition-guide-entry";
import { NutritionPlanHelp } from "@/components/client/nutrition-plan-help";
import { MacroSplitRing } from "@/components/nutrition-macro-ring";
import { MEAL_ORDER, MEAL_TYPE_ICON, MEAL_TYPE_TO_SLUG } from "@/lib/nutrition-meal-slugs";
import { mealMacroTargetGrams } from "@/lib/nutrition-autofill";
import type { NutritionPlanMealTarget } from "@/lib/db/queries/nutrition";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { TextLink } from "@/design-system/atoms/text-link";
import { PageHeader } from "@/design-system/layout/page-header";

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
  recipes,
  substitutions,
}: {
  assignmentId: string;
  plan: {
    dailyKcal: number;
    proteinG: number;
    carbG: number;
    fatG: number;
  };
  mealTargets: NutritionPlanMealTarget[];
  foodItems: FoodItem[];
  recipes: Recipe[];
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

  const recipesByMealType = new Map<string, Recipe[]>();
  for (const recipe of recipes) {
    const list = recipesByMealType.get(recipe.mealType) ?? [];
    list.push(recipe);
    recipesByMealType.set(recipe.mealType, list);
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Výživový plán"
        actions={
          <>
            <TextLink
              href={`/client/plan/${assignmentId}/tisk`}
              newTab
              variant="quiet"
              className="flex shrink-0 items-center gap-1.5 text-sm"
            >
              <Printer className="size-4" strokeWidth={1.75} />
              Vytisknout / PDF
            </TextLink>
            <TextLink
              href={`/client/plan/${assignmentId}/pruvodce`}
              variant="quiet"
              className="flex shrink-0 items-center gap-1.5 text-sm"
            >
              <BookOpen className="size-4" strokeWidth={1.75} />
              Průvodce výživou
            </TextLink>
            <NutritionPlanHelp />
          </>
        }
      />

      <Card>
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

      <NutritionGuideEntry assignmentId={assignmentId} />

      <div className="flex flex-col gap-3">
        <h3 className="text-h2 text-foreground">Jídla dne</h3>
        {sortedTargets.length === 0 && (
          <EmptyState>
            Rozpis jednotlivých jídel se připravuje.
          </EmptyState>
        )}
        <div className="flex flex-col gap-2">
          {sortedTargets.map((target) => {
            const hasItems = (itemCountByTarget.get(target.id) ?? 0) > 0;
            const mealKcal = Math.round((plan.dailyKcal * target.pctOfDaily) / 100);
            const Icon = MEAL_TYPE_ICON[target.mealType];
            const proteinG = target.proteinG ?? mealMacroTargetGrams("Bílkoviny", plan, target.pctOfDaily);
            const carbG = target.carbG ?? mealMacroTargetGrams("Sacharidy", plan, target.pctOfDaily);
            const fatG = target.fatG ?? mealMacroTargetGrams("Tuky", plan, target.pctOfDaily);
            const BilkovinyIcon = MACRO_ICON["Bílkoviny"];
            const SacharidyIcon = MACRO_ICON["Sacharidy"];
            const TukyIcon = MACRO_ICON["Tuky"];
            return (
              <Link
                key={target.id}
                href={`/client/plan/${assignmentId}/${MEAL_TYPE_TO_SLUG[target.mealType]}`}
              >
                <Card interactive>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <IconChip>
                        {Icon && <Icon className="size-4.5" strokeWidth={1.75} />}
                      </IconChip>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="font-medium text-foreground">{target.mealType}</span>
                        {!hasItems && (
                          <span className="text-xs text-muted-foreground">
                            obsah se připravuje
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline">
                          {target.pctOfDaily} % dne · {mealKcal} kcal
                        </Badge>
                        {target.requiredScore !== null && (
                          <Badge variant="outline">skóre {target.requiredScore}</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 border-t border-border pt-3 text-xs font-medium text-muted-foreground">
                      <span className="flex items-center gap-1" title="Bílkoviny">
                        <BilkovinyIcon className="size-3.5 shrink-0" strokeWidth={1.5} />
                        <span className="tabular-nums">{Math.round(proteinG)} g</span>
                      </span>
                      <span className="flex items-center gap-1" title="Sacharidy">
                        <SacharidyIcon className="size-3.5 shrink-0" strokeWidth={1.5} />
                        <span className="tabular-nums">{Math.round(carbG)} g</span>
                      </span>
                      <span className="flex items-center gap-1" title="Tuky">
                        <TukyIcon className="size-3.5 shrink-0" strokeWidth={1.5} />
                        <span className="tabular-nums">{Math.round(fatG)} g</span>
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {recipes.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-h2 text-foreground">
            Vzorové recepty
          </h3>
          <div className="flex flex-col gap-4">
            {sortedTargets
              .filter((target) => (recipesByMealType.get(target.mealType) ?? []).length > 0)
              .map((target) => (
                <div key={target.id} className="flex flex-col gap-2">
                  <h4 className="text-h4 text-muted-foreground">
                    {target.mealType}
                  </h4>
                  <div className="flex flex-col gap-2">
                    {recipesByMealType.get(target.mealType)!.map((recipe) => (
                      <Card key={recipe.id}>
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
              ))}
          </div>
        </div>
      )}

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
