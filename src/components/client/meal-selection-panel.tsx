"use client";

import { useMemo, useState, useTransition } from "react";

import {
  applyFavoriteCombo,
  toggleMealFoodItemSelection,
} from "@/app/client/actions";
import { FavoriteCombosRow } from "@/components/client/favorite-combos-row";
import {
  getFoodItemTier,
  MealFoodsAccordion,
  type FoodItem,
} from "@/components/client/meal-foods-table";
import { MealScoreSummary } from "@/components/client/meal-score-summary";
import type { FavoriteCombo, NutritionFood } from "@/lib/db/queries/nutrition";

// A "D" tier food is still worth 1 full skóre point if taken in full (see
// NutritionPlanHelp step 5) — same point value as tier 1, just with the
// inline warning in MealFoodsAccordion nudging the client to take less.
function tierPoints(tier: number | "D" | null): number {
  if (tier === "D") return 1;
  return tier ?? 0;
}

// Owns the one piece of state the score summary, favorites row and food
// table all need to agree on: which rows are currently checked. Toggling a
// row or applying a favorite updates this optimistically and fires the
// matching server action in the background — same useTransition pattern as
// PortionCell (meal-foods-table.tsx).
export function MealSelectionPanel({
  assignmentId,
  mealTargetId,
  mealType,
  requiredScore,
  items,
  foods,
  favorites,
}: {
  assignmentId: string;
  mealTargetId: string;
  mealType: string;
  requiredScore: number;
  items: FoodItem[];
  foods: NutritionFood[];
  favorites: FavoriteCombo[];
}) {
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(items.map((item) => [item.id, item.selectedByClient]))
  );
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const foodsById = useMemo(() => new Map(foods.map((food) => [food.id, food])), [foods]);

  // Per macro, not just one flat total — NutritionPlanHelp's own order
  // (bílkoviny → sacharidy → tuky) means a "complete" selection is supposed
  // to draw from more than one table, not stack four tier-1 Sacharidy rows
  // and call it done. MealScoreSummary uses this both for the total and to
  // flag "numerically enough but only from one category."
  const scoreByMacro = useMemo(() => {
    const totals: Record<string, number> = { Sacharidy: 0, Bílkoviny: 0, Tuky: 0 };
    for (const item of items) {
      if (!selected[item.id]) continue;
      totals[item.macro] = (totals[item.macro] ?? 0) + tierPoints(getFoodItemTier(item, foodsById));
    }
    return totals;
  }, [items, selected, foodsById]);

  const selectedCount = useMemo(
    () => Object.values(selected).filter(Boolean).length,
    [selected]
  );

  function toggle(itemId: string, next: boolean) {
    setSelected((prev) => ({ ...prev, [itemId]: next }));
    startTransition(() => {
      toggleMealFoodItemSelection(assignmentId, itemId, next);
    });
  }

  function applyFavorite(favorite: FavoriteCombo) {
    const wantedFoodIds = new Set(favorite.items.map((entry) => entry.foodId));
    setSelected(
      Object.fromEntries(items.map((item) => [item.id, wantedFoodIds.has(item.foodId)]))
    );
    setApplyingId(favorite.id);
    startTransition(async () => {
      await applyFavoriteCombo(assignmentId, mealTargetId, favorite.id);
      setApplyingId(null);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <FavoriteCombosRow
        favorites={favorites}
        onApply={applyFavorite}
        applyingId={applyingId}
      />
      <MealScoreSummary
        assignmentId={assignmentId}
        mealTargetId={mealTargetId}
        mealType={mealType}
        requiredScore={requiredScore}
        scoreByMacro={scoreByMacro}
        selectedCount={selectedCount}
      />
      <MealFoodsAccordion
        assignmentId={assignmentId}
        items={items}
        foods={foods}
        selected={selected}
        onToggle={toggle}
      />
    </div>
  );
}
