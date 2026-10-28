"use client";

import { useRef, useState, useTransition } from "react";
import { Check, ChevronDownIcon, Pencil, Scale, Flame, Utensils } from "lucide-react";

import { updateMyClientPortionNote } from "@/app/client/actions";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { NutritionFood } from "@/lib/db/queries/nutrition";
import { MACRO_ICON } from "@/lib/nutrition-macro-icons";
import {
  effectiveBilkovinyTier,
  effectiveSacharidyTier,
  formatHouseholdPortionNote,
} from "@/lib/nutrition-autofill";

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
};

// Mirrors MacroSection/FoodTable's own tierFor in the admin editor — a
// manual Skóre override (persisted on the row) always wins, otherwise it's
// derived live from the food's own per-100g density. "D" (doplněk) is
// stored as 0.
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

// Splits off a trailing "(detail)" parenthetical, e.g. "lžíce (syrové)" →
// ["lžíce", "syrové"] — shared by FoodNameCell and PortionCell so a food
// name's category aside and a portion's "(syrové)"/"(balení)" aside split
// the same way.
export function splitParenthetical(text: string): [string, string | null] {
  const match = text.match(/^(.+?)\s*\((.+)\)$/);
  return match ? [match[1], match[2]] : [text, null];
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
          className="h-6 w-28 min-w-0 rounded-md border border-input bg-transparent px-1.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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

  // The household_unit_label's own "(syrové)"/"(balení)" aside is dropped
  // here on purpose — it only applies to some foods (not e.g. meat in
  // general), so a blanket rule belongs in NutritionPlanHelp's own wording
  // instead of a per-row note that wouldn't even show up on every row.
  const [main] = splitParenthetical(clientNote || computedNote);

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="group flex min-w-0 items-center gap-1"
    >
      <Utensils className="size-3 shrink-0" />
      <span className="truncate">{main}</span>
      <Pencil className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

const MACRO_ORDER = ["Sacharidy", "Bílkoviny", "Tuky"];

// Each macro table can run 20-30 rows — showing all of them at once per
// macro (×3) is a wall of text nobody needs in front of them right away.
// Same fix as mereni/page.tsx's own history list: a short visible slice
// plus a Collapsible "show the rest" toggle.
const VISIBLE_ITEMS_LIMIT = 8;

// Same parenthetical-category split as the admin editor's FoodNameCell — a
// handful of catalog rows average several foods together (e.g. "Bobule,
// citrusy a peckovice (Meloun vodní, Jahody, ...)"). One line now (the row
// itself is single-line, see FoodRow), so short+detail sit side by side and
// truncate together instead of wrapping to a second line — full name is
// still there on hover via title.
function FoodNameCell({ name }: { name: string }) {
  const [short, detail] = splitParenthetical(name);
  if (!detail) {
    return (
      <span className="block truncate text-sm font-medium" title={name}>
        {name}
      </span>
    );
  }
  return (
    <span className="flex min-w-0 items-baseline gap-1.5 truncate" title={name}>
      <span className="shrink-0 text-sm font-medium">{short}</span>
      <span className="truncate text-xs text-muted-foreground italic">({detail})</span>
    </span>
  );
}

// A plain reference row, not its own card — the macro panel around it (see
// MealFoodsTable below) is already one rounded-2xl bg-card island. Read-only
// aside from Porce (the client's own aside, see PortionCell) — this is a
// reference list the client combines foods from by hand (see
// NutritionPlanHelp), not a daily checklist the app tracks.
function FoodRow({
  assignmentId,
  item,
  tier,
  portionFor,
}: {
  assignmentId: string;
  item: FoodItem;
  tier: number | "D" | null;
  portionFor: (item: FoodItem) => string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl p-3">
      {/* One line, everything in it. Porce/Gramáž/Energie keep fixed widths
          (Porce varies wildly in length) so they stay aligned down the list
          instead of each shifting the next column sideways. */}
      <div className="min-w-0 flex-1">
        <FoodNameCell name={item.name} />
      </div>
      <div className="hidden w-28 shrink-0 items-center gap-1 text-xs text-muted-foreground sm:flex">
        <PortionCell
          assignmentId={assignmentId}
          foodItemId={item.id}
          computedNote={portionFor(item)}
          clientNote={item.clientPortionNote}
        />
      </div>
      <span className="flex w-16 shrink-0 items-center gap-1 text-xs text-muted-foreground">
        <Scale className="size-3 shrink-0" />
        <span className="tabular-nums">{item.grams} g</span>
      </span>
      <span className="flex w-20 shrink-0 items-center gap-1 text-xs text-muted-foreground">
        <Flame className="size-3 shrink-0" />
        <span className="tabular-nums">{item.energyKcal} kcal</span>
      </span>
      <Badge variant="outline" className="shrink-0">
        {tier ?? "—"}
      </Badge>
    </div>
  );
}

export function MealFoodsTable({
  assignmentId,
  items,
  foods,
}: {
  assignmentId: string;
  items: FoodItem[];
  foods: NutritionFood[];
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
    <div className="flex flex-col gap-6">
      {nonEmptyMacros.map((macro) => {
        // Same split the trainer already used on paper (see the reference
        // PDF): doplněk (D) foods aren't "worse" scored options sunk to the
        // bottom of the same list, they're a genuinely separate, shorter
        // "na doplnění" group with no score column at all — a dash, not a
        // badge. Each group keeps cheapest-energy-first within itself.
        const allItems = byMacro.get(macro) ?? [];
        const scoredItems = allItems
          .filter((item) => tierFor(item) !== "D")
          .sort((a, b) => a.energyKcal - b.energyKcal);
        const doplnekItems = allItems
          .filter((item) => tierFor(item) === "D")
          .sort((a, b) => a.energyKcal - b.energyKcal);
        const visibleItems = scoredItems.slice(0, VISIBLE_ITEMS_LIMIT);
        const restItems = scoredItems.slice(VISIBLE_ITEMS_LIMIT);
        const MacroIcon = MACRO_ICON[macro];

        return (
          <div key={macro} className="flex flex-col gap-2">
            <div className="flex items-center gap-3 py-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
                <MacroIcon className="size-4" strokeWidth={1.5} />
              </span>
              <span className="flex-1 text-lg font-medium tracking-tight">{macro}</span>
              <span className="hidden text-sm text-muted-foreground sm:inline">
                {allItems.length} surovin
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:p-4">
              {visibleItems.map((item) => (
                <FoodRow
                  key={item.id}
                  assignmentId={assignmentId}
                  item={item}
                  tier={tierFor(item)}
                  portionFor={portionFor}
                />
              ))}
              {restItems.length > 0 && (
                <Collapsible className="flex flex-col">
                  <CollapsiblePanel>
                    <div className="flex flex-col gap-1">
                      {restItems.map((item) => (
                        <FoodRow
                          key={item.id}
                          assignmentId={assignmentId}
                          item={item}
                          tier={tierFor(item)}
                          portionFor={portionFor}
                        />
                      ))}
                    </div>
                  </CollapsiblePanel>
                  <CollapsibleTrigger className="group mt-1 flex w-fit items-center gap-1.5 px-3 py-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                    Zobrazit další suroviny ({restItems.length})
                    <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
                  </CollapsibleTrigger>
                </Collapsible>
              )}
            </div>

            {doplnekItems.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="px-3 pt-1 text-xs font-medium text-muted-foreground">
                  {macro} (na doplnění)
                </span>
                <div className="flex flex-col gap-1 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:p-4">
                  {doplnekItems.map((item) => (
                    <FoodRow
                      key={item.id}
                      assignmentId={assignmentId}
                      item={item}
                      tier={null}
                      portionFor={portionFor}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
