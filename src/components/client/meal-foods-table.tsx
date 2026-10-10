"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Pencil, TriangleAlert } from "lucide-react";

import { updateMyClientPortionNote } from "@/app/client/actions";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import type { NutritionFood } from "@/lib/db/queries/nutrition";
import {
  effectiveBilkovinyTier,
  effectiveSacharidyTier,
  formatHouseholdPortionNote,
} from "@/lib/nutrition-autofill";
import { cn } from "@/lib/utils";

export type FoodItem = {
  id: string;
  foodId: string;
  macro: string;
  name: string;
  score: number | null;
  portionNote: string | null;
  // The client's own "u mě je to jinak" override — shown INSTEAD of the
  // computed portionNote (never both, see PortionCell), null until the
  // client sets one via the pencil affordance.
  clientPortionNote: string | null;
  grams: number;
  energyKcal: number;
  // The client's own "I'm using this today" pick — see
  // nutritionPlanFoodItems.selectedByClient in schema.ts. Kept here as the
  // row's last-saved state; the live checked state while the page is open
  // lives in the parent (MealSelectionPanel), not here.
  selectedByClient: boolean;
};

// Mirrors MacroSection/FoodTable's own tierFor in the admin editor — a
// manual Skóre override (persisted on the row) always wins, otherwise it's
// derived live from the food's own per-100g density. "D" (doplněk) is
// stored as 0. Exported (not a closure) so MealSelectionPanel can reuse it
// for the live score tally without duplicating the macro branching.
export function getFoodItemTier(
  item: Pick<FoodItem, "macro" | "name" | "score" | "foodId">,
  foodsById: Map<string, NutritionFood>
): number | "D" | null {
  if (item.score != null) return item.score === 0 ? "D" : item.score;
  if (item.macro === "Tuky") return null;
  const food = foodsById.get(item.foodId);
  if (!food || food.energyKcalPer100g == null) return null;
  if (item.macro === "Sacharidy" && food.carbGPer100g != null) {
    return effectiveSacharidyTier({
      name: item.name,
      energyKcalPer100g: food.energyKcalPer100g,
      carbGPer100g: food.carbGPer100g,
    });
  }
  if (item.macro === "Bílkoviny" && food.proteinGPer100g != null) {
    return effectiveBilkovinyTier({
      name: item.name,
      energyKcalPer100g: food.energyKcalPer100g,
      proteinGPer100g: food.proteinGPer100g,
    });
  }
  return null;
}

// The Porce cell, editable by the client — tap the pencil to type in your
// own count ("u mě je to 5 plátků, ne 3") when your product doesn't match
// what the trainer assumed. Purely a personal aside: never touches
// grams/energyKcal, and once set, replaces the trainer's computed value in
// this view rather than sitting next to it (two numbers for the same food
// would just be confusing) — the trainer still sees their own number in the
// admin editor, plus this note as a read-only aside there.
function PortionCell({
  assignmentId,
  foodItemId,
  computedNote,
  clientNote,
}: {
  assignmentId: string;
  foodItemId: string;
  computedNote: string;
  clientNote: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function save() {
    const value = inputRef.current?.value ?? "";
    startTransition(async () => {
      await updateMyClientPortionNote(assignmentId, foodItemId, value);
      setEditing(false);
    });
  }

  if (editing) {
    return (
      <div className="flex min-w-0 items-center gap-1">
        <input
          ref={inputRef}
          defaultValue={clientNote ?? ""}
          placeholder={computedNote}
          autoFocus
          disabled={pending}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") setEditing(false);
          }}
          className="h-7 w-full min-w-0 rounded-md border border-input bg-transparent px-1.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <Check className="size-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="group flex min-w-0 items-center gap-1 text-left"
    >
      <span className="truncate text-sm text-muted-foreground">
        {clientNote || computedNote}
      </span>
      <Pencil className="size-3 shrink-0 text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

// Same order/columns as the admin editor's own FoodTable (Potravina/Skóre/
// Porce/Gramáž/Energie), plus a leading checkbox column the admin table
// doesn't have — this is where the client actually picks what they're
// eating, not just a read-only mirror of it anymore.
const MACRO_ORDER = ["Sacharidy", "Bílkoviny", "Tuky"];
const ROW_GRID = "grid grid-cols-[1.5rem_1fr_4.5rem_9rem_5.5rem_6.5rem] gap-2";

// Same parenthetical-category split as the admin editor's FoodNameCell — a
// handful of catalog rows average several foods together (e.g. "Bobule,
// citrusy a peckovice (Meloun vodní, Jahody, ...)") and that detail is
// worth keeping visible but secondary to the short name.
function FoodNameCell({ name }: { name: string }) {
  const match = name.match(/^(.+?)\s*\((.+)\)$/);
  if (!match) {
    return (
      <span className="truncate text-sm" title={name}>
        {name}
      </span>
    );
  }
  const [, short, detail] = match;
  return (
    <span className="flex min-w-0 flex-col" title={name}>
      <span className="truncate text-sm font-medium">{short}</span>
      <span className="truncate text-xs text-muted-foreground italic">({detail})</span>
    </span>
  );
}

export function MealFoodsAccordion({
  assignmentId,
  items,
  foods,
  selected,
  onToggle,
}: {
  assignmentId: string;
  items: FoodItem[];
  foods: NutritionFood[];
  // Which foodItem ids are currently checked — owned by the parent
  // (MealSelectionPanel), not this component, so the live score summary and
  // the table always agree on the same state.
  selected: Record<string, boolean>;
  onToggle: (itemId: string, next: boolean) => void;
}) {
  const foodsById = new Map(foods.map((food) => [food.id, food]));

  function tierFor(item: FoodItem) {
    return getFoodItemTier(item, foodsById);
  }

  // Same as the admin editor's own FoodItemRow: Porce is a derived field
  // recomputed live from the food's CURRENT catalog household unit, never
  // trusted from the row's own stored portion_note — that column can be
  // stale for a food item seeded before the catalog had a household unit
  // for it (see migration 0065), and unlike grams/energyKcal it's not
  // something a trainer ever hand-edits as free text, so there's nothing
  // to lose by always recomputing it here.
  function portionFor(item: FoodItem): string {
    const food = foodsById.get(item.foodId);
    const label = food?.householdUnitLabel ?? null;
    const unitGrams = food?.householdUnitGrams ?? null;
    return formatHouseholdPortionNote(item.grams, label, unitGrams) ?? (label ? "" : "—");
  }

  const byMacro = new Map<string, FoodItem[]>();
  for (const macro of MACRO_ORDER) byMacro.set(macro, []);
  for (const item of items) {
    byMacro.get(item.macro)?.push(item);
  }
  const nonEmptyMacros = MACRO_ORDER.filter((macro) => (byMacro.get(macro) ?? []).length > 0);

  return (
    <Accordion multiple defaultValue={nonEmptyMacros} className="flex flex-col gap-3">
      {nonEmptyMacros.map((macro) => {
        // Same sort as FoodTable — doplněk (D) rows sink to the bottom,
        // otherwise cheapest-energy first.
        const macroItems = [...(byMacro.get(macro) ?? [])].sort((a, b) => {
          const aIsDoplnek = tierFor(a) === "D";
          const bIsDoplnek = tierFor(b) === "D";
          if (aIsDoplnek !== bIsDoplnek) return aIsDoplnek ? 1 : -1;
          return a.energyKcal - b.energyKcal;
        });

        return (
          <AccordionItem key={macro} value={macro}>
            <AccordionTrigger>
              <span className="flex-1 text-left">{macro}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {macroItems.length} surovin
              </span>
            </AccordionTrigger>
            <AccordionPanel>
              <div className="overflow-x-auto rounded-lg border border-border">
                <div className="min-w-[34rem]">
                  <div
                    className={cn(
                      ROW_GRID,
                      "items-center border-b border-border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground"
                    )}
                  >
                    <span aria-hidden="true" />
                    <span>Potravina</span>
                    <span>Skóre</span>
                    <span>Porce</span>
                    <span>Gramáž</span>
                    <span>Energie</span>
                  </div>
                  <div className="divide-y divide-border">
                    {macroItems.map((item) => {
                      const tier = tierFor(item);
                      const isChecked = selected[item.id] ?? false;
                      return (
                        <div key={item.id} className="flex flex-col">
                          <div
                            className={cn(
                              ROW_GRID,
                              "items-center px-3 py-2 transition-colors",
                              isChecked && "bg-wine/5"
                            )}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) =>
                                onToggle(item.id, checked === true)
                              }
                              aria-label={`Vybrat ${item.name}`}
                            />
                            <FoodNameCell name={item.name} />
                            <Badge variant="outline" className="w-fit">
                              {tier ?? "—"}
                            </Badge>
                            <PortionCell
                              assignmentId={assignmentId}
                              foodItemId={item.id}
                              computedNote={portionFor(item)}
                              clientNote={item.clientPortionNote}
                            />
                            <span className="text-sm tabular-nums">{item.grams} g</span>
                            <span className="text-sm tabular-nums text-muted-foreground">
                              {item.energyKcal} kcal
                            </span>
                          </div>
                          {isChecked && tier === "D" && (
                            <div className="flex items-start gap-1.5 bg-wine/5 px-3 pb-2 pl-9 text-xs text-amber-700 dark:text-amber-500">
                              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                              <span>
                                Tohle celé je dost — vezmi jen část a zbytek
                                dorovnej jinou surovinou ze stejné tabulky.
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </AccordionPanel>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
