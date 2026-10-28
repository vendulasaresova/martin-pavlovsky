"use client";

import {
  getFoodItemTier,
  splitParenthetical,
  type FoodItem,
} from "@/components/client/meal-foods-table";
import type { NutritionFood, NutritionPlanMealTarget } from "@/lib/db/queries/nutrition";
import { MEAL_ORDER } from "@/lib/nutrition-meal-slugs";
import {
  formatHouseholdPortionNote,
  mealMacroTargetGrams,
} from "@/lib/nutrition-autofill";

type Recipe = { id: string; mealType: string; name: string; description: string };

// getNutritionPlan's own foodItems shape includes mealTargetId (needed here
// to group by meal) — FoodItem (meal-foods-table.tsx) drops it since that
// component always receives an already-one-meal slice.
type PrintFoodItem = FoodItem & { mealTargetId: string };

// Print-only — a world apart from MealFoodsTable (meal-foods-table.tsx):
// no editing, no "show more", every row on the page since this is meant to
// be printed/saved as one document and read away from the app (fridge,
// kitchen counter). Plain <table>s, not cards — they paginate correctly
// with the browser's own print engine, which flex/grid cards don't.
function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background shadow-lg"
    >
      Vytisknout / Uložit jako PDF
    </button>
  );
}

function OverviewTable({
  plan,
}: {
  plan: { dailyKcal: number; proteinG: number; carbG: number; fatG: number };
}) {
  const proteinKcal = plan.proteinG * 4;
  const carbKcal = plan.carbG * 4;
  const fatKcal = plan.fatG * 9;
  const totalKcal = proteinKcal + carbKcal + fatKcal || 1;

  const cols = [
    { label: "Bílkoviny", kcal: proteinKcal, g: plan.proteinG },
    { label: "Sacharidy", kcal: carbKcal, g: plan.carbG },
    { label: "Tuky", kcal: fatKcal, g: plan.fatG },
  ];

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-foreground/20 text-left">
          <th className="py-2 font-semibold">Celkem</th>
          {cols.map((c) => (
            <th key={c.label} className="py-2 text-right font-semibold">
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-foreground/10">
          <td className="py-1.5 text-muted-foreground">% z CEP</td>
          {cols.map((c) => (
            <td key={c.label} className="py-1.5 text-right tabular-nums">
              {Math.round((c.kcal / totalKcal) * 100)}%
            </td>
          ))}
        </tr>
        <tr className="border-b border-foreground/10">
          <td className="py-1.5 text-muted-foreground">Energie</td>
          {cols.map((c) => (
            <td key={c.label} className="py-1.5 text-right tabular-nums">
              {Math.round(c.kcal)} kcal
            </td>
          ))}
        </tr>
        <tr>
          <td className="py-1.5 text-muted-foreground">Gramů</td>
          {cols.map((c) => (
            <td key={c.label} className="py-1.5 text-right tabular-nums">
              {c.g} g
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function ChodTable({
  plan,
  mealTargets,
}: {
  plan: { dailyKcal: number; proteinG: number; carbG: number; fatG: number };
  mealTargets: NutritionPlanMealTarget[];
}) {
  const sorted = [...mealTargets].sort(
    (a, b) => MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType)
  );

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-foreground/20 text-left">
          <th className="py-2 font-semibold">Chod</th>
          <th className="py-2 text-right font-semibold">% CEP</th>
          <th className="py-2 text-right font-semibold">Energie</th>
          <th className="py-2 text-right font-semibold">Bílkoviny</th>
          <th className="py-2 text-right font-semibold">Sacharidy</th>
          <th className="py-2 text-right font-semibold">Tuky</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((target) => {
          const proteinG =
            target.proteinG ?? mealMacroTargetGrams("Bílkoviny", plan, target.pctOfDaily);
          const carbG = target.carbG ?? mealMacroTargetGrams("Sacharidy", plan, target.pctOfDaily);
          const fatG = target.fatG ?? mealMacroTargetGrams("Tuky", plan, target.pctOfDaily);
          const kcal = Math.round((plan.dailyKcal * target.pctOfDaily) / 100);
          return (
            <tr key={target.id} className="border-b border-foreground/10">
              <td className="py-1.5 font-medium">{target.mealType}</td>
              <td className="py-1.5 text-right tabular-nums">{target.pctOfDaily} %</td>
              <td className="py-1.5 text-right tabular-nums">{kcal} kcal</td>
              <td className="py-1.5 text-right tabular-nums">{Math.round(proteinG)} g</td>
              <td className="py-1.5 text-right tabular-nums">{Math.round(carbG)} g</td>
              <td className="py-1.5 text-right tabular-nums">{Math.round(fatG)} g</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function FoodItemsTable({
  title,
  items,
  foodsById,
}: {
  title: string;
  items: FoodItem[];
  foodsById: Map<string, NutritionFood>;
}) {
  function portionFor(item: FoodItem): string {
    const food = foodsById.get(item.foodId);
    const label = food?.householdUnitLabel ?? null;
    const unitGrams = food?.householdUnitGrams ?? null;
    const note = formatHouseholdPortionNote(item.grams, label, unitGrams);
    return note ? splitParenthetical(note)[0] : "—";
  }

  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-foreground/20 text-left">
          <th className="py-2 font-semibold">{title}</th>
          <th className="w-16 py-2 text-right font-semibold">Skóre</th>
          <th className="w-32 py-2 text-right font-semibold">Množství</th>
          <th className="w-20 py-2 text-right font-semibold">Gramáž</th>
          <th className="w-24 py-2 text-right font-semibold">Energie</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const tier = getFoodItemTier(item, foodsById);
          const [name] = splitParenthetical(item.name);
          return (
            <tr key={item.id} className="border-b border-foreground/10">
              <td className="py-1.5">{name}</td>
              <td className="py-1.5 text-right tabular-nums">{tier === "D" ? "-" : (tier ?? "—")}</td>
              <td className="py-1.5 text-right">{portionFor(item)}</td>
              <td className="py-1.5 text-right tabular-nums">{item.grams} g</td>
              <td className="py-1.5 text-right tabular-nums">{item.energyKcal} kcal</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function MealSection({
  target,
  items,
  foods,
  recipes,
}: {
  target: NutritionPlanMealTarget;
  items: FoodItem[];
  foods: NutritionFood[];
  recipes: Recipe[];
}) {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  const macroOrder = ["Bílkoviny", "Sacharidy", "Tuky"];

  return (
    <section className="flex flex-col gap-6 print:break-before-page">
      <h2 className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
        {target.mealType}
        <span className="rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background">
          Požadované skóre = {target.requiredScore ?? 3}
        </span>
      </h2>

      {macroOrder.map((macro) => {
        const macroItems = items.filter((item) => item.macro === macro);
        if (macroItems.length === 0) return null;
        const scored = macroItems
          .filter((item) => getFoodItemTier(item, foodsById) !== "D")
          .sort((a, b) => a.energyKcal - b.energyKcal);
        const doplnek = macroItems
          .filter((item) => getFoodItemTier(item, foodsById) === "D")
          .sort((a, b) => a.energyKcal - b.energyKcal);
        return (
          <div key={macro} className="flex flex-col gap-3">
            <FoodItemsTable title={macro} items={scored} foodsById={foodsById} />
            {doplnek.length > 0 && (
              <FoodItemsTable
                title={`${macro} (na doplnění)`}
                items={doplnek}
                foodsById={foodsById}
              />
            )}
          </div>
        );
      })}

      {recipes.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold tracking-tight">Příklady {target.mealType.toLowerCase()}</h3>
          <div className="flex flex-col gap-3">
            {recipes.map((recipe) => (
              <div key={recipe.id} className="flex flex-col gap-1">
                <span className="font-medium">{recipe.name}</span>
                <p className="text-sm text-muted-foreground">{recipe.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function NutritionPlanPrint({
  plan,
  mealTargets,
  foodItems,
  foods,
  recipes,
}: {
  plan: {
    title: string;
    subtitle: string | null;
    dailyKcal: number;
    proteinG: number;
    carbG: number;
    fatG: number;
  };
  mealTargets: NutritionPlanMealTarget[];
  foodItems: PrintFoodItem[];
  foods: NutritionFood[];
  recipes: Recipe[];
}) {
  const sortedTargets = [...mealTargets].sort(
    (a, b) => MEAL_ORDER.indexOf(a.mealType) - MEAL_ORDER.indexOf(b.mealType)
  );
  const itemsByTarget = new Map<string, FoodItem[]>();
  for (const item of foodItems) {
    const list = itemsByTarget.get(item.mealTargetId) ?? [];
    list.push(item);
    itemsByTarget.set(item.mealTargetId, list);
  }
  const recipesByMealType = new Map<string, Recipe[]>();
  for (const recipe of recipes) {
    const list = recipesByMealType.get(recipe.mealType) ?? [];
    list.push(recipe);
    recipesByMealType.set(recipe.mealType, list);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 py-8 print:py-0">
      <PrintButton />

      <header className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-4xl font-bold tracking-tight">{plan.title}</h1>
        <p className="text-muted-foreground">
          {plan.subtitle ?? "Makra na papíře, chutě na talíři. Kombinuj podle sebe a najdi si svoje oblíbená jídla."}
        </p>
      </header>

      <OverviewTable plan={plan} />

      <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-3">
        <span className="font-medium">Denní příjem</span>
        <span className="font-medium tabular-nums">{plan.dailyKcal} kcal</span>
      </div>

      <ChodTable plan={plan} mealTargets={mealTargets} />

      {/* Gramáž je vždy syrová váha — řečeno jednou tady, ne u každé
          suroviny zvlášť (stejný důvod jako v NutritionPlanHelp). */}
      <p className="text-center text-xs text-muted-foreground">
        Gramáž je vždy syrová váha suroviny, před vařením nebo pečením.
      </p>

      {sortedTargets.map((target) => (
        <MealSection
          key={target.id}
          target={target}
          items={itemsByTarget.get(target.id) ?? []}
          foods={foods}
          recipes={recipesByMealType.get(target.mealType) ?? []}
        />
      ))}
    </div>
  );
}
