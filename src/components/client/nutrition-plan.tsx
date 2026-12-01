import Link from "next/link";
import { ArrowRight, ChevronRight, Flame, Hourglass, Printer } from "lucide-react";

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
} from "@/design-system/molecules/card";
import { MACRO_ICON } from "@/lib/nutrition-macro-icons";
import { NutritionGuideEntry, RecipesEntry } from "@/components/client/nutrition-guide-entry";
import { NutritionPlanHelp } from "@/components/client/nutrition-plan-help";
import { MEAL_ORDER, MEAL_TYPE_ICON, MEAL_TYPE_TO_SLUG } from "@/lib/nutrition-meal-slugs";
import { mealMacroTargetGrams } from "@/lib/nutrition-autofill";
import type { NutritionPlanMealTarget } from "@/lib/db/queries/nutrition";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { Stat } from "@/design-system/molecules/stat";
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


  // Each macro's share of the energy from its grams (protein and carbs
  // 4 kcal/g, fat 9 kcal/g), the same way MacroSplitRing draws it.
  const macroKcal = [
    { label: "Bílkoviny", grams: plan.proteinG, kcal: plan.proteinG * 4 },
    { label: "Sacharidy", grams: plan.carbG, kcal: plan.carbG * 4 },
    { label: "Tuky", grams: plan.fatG, kcal: plan.fatG * 9 },
  ];
  const macroKcalSum = macroKcal.reduce((sum, macro) => sum + macro.kcal, 0);
  const macroShares = macroKcal.map((macro) => ({
    ...macro,
    percent: macroKcalSum > 0 ? Math.round((macro.kcal / macroKcalSum) * 100) : 0,
  }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Výživový plán"
        actions={
          <>
            <NutritionPlanHelp />
            <TextLink
              href={`/client/plan/${assignmentId}/tisk`}
              newTab
              variant="quiet"
              className="flex shrink-0 items-center gap-1.5 text-sm"
            >
              <Printer className="size-4" strokeWidth={1.75} />
              Vytisknout / PDF
            </TextLink>
          </>
        }
      />

      {/* Top row, two halves: the day's numbers on a muted card (the Skóre
          formy look), the ways into Průvodce výživou and Recepty beside it. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="bg-muted">
          <CardContent className="flex flex-col gap-5 sm:gap-6">
            <Stat
              size="lg"
              value={`${plan.dailyKcal} kcal`}
              label={
                <span className="inline-flex items-center gap-1">
                  <Flame className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                  denní příjem
                </span>
              }
            />
            {/* Exactly a third each, like columns; the makroživina icon sits
                quietly by its name, as in the Jídla dne rows below. */}
            <div className="grid grid-cols-3 gap-4 border-t border-border pt-5 sm:pt-6">
              {macroShares.map((macro) => {
                const MacroIcon = MACRO_ICON[macro.label];
                return (
                  <Stat
                    key={macro.label}
                    value={`${macro.grams} g`}
                    label={
                      <span className="inline-flex items-center gap-1">
                        <MacroIcon className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                        {macro.label}
                      </span>
                    }
                    caption={`${macro.percent} % energie`}
                  />
                );
              })}
            </div>
          </CardContent>
        </Card>
        {/* Same spacing between the two as between the Jídla dne cards. */}
        <div className="flex flex-col gap-2">
          <NutritionGuideEntry assignmentId={assignmentId} className="flex-1" />
          <RecipesEntry assignmentId={assignmentId} className="flex-1" />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-h2 text-foreground">Jídla dne</h3>
        {sortedTargets.length === 0 && (
          <EmptyState variant="pending" title="Jídla připravuju">
            Rozpis jednotlivých jídel tu najdeš, jakmile bude hotový.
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
                className="group"
              >
                <Card interactive>
                  {/* Icon, then what jídlo (and its share of the day) with its
                      makroživiny beside it on a computer, under it on a phone;
                      the arrow always right, in the middle. */}
                  <CardContent className="flex items-center gap-3">
                    <IconChip>
                      {Icon && <Icon className="size-4.5" strokeWidth={1.75} />}
                    </IconChip>
                    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-foreground">{target.mealType}</span>
                          <Badge variant="outline">
                            {target.pctOfDaily} % dne · {mealKcal} kcal
                          </Badge>
                        </span>
                        {!hasItems && (
                          <Badge variant="muted" className="w-fit font-normal">
                            <Hourglass />
                            Připravuje se
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground">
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
                    </div>
                    <ChevronRight
                      className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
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
