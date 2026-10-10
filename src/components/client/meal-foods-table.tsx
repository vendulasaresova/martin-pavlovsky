"use client";

import { useRef, useState, useTransition } from "react";
import { Check, ChevronDownIcon, Pencil, TriangleAlert } from "lucide-react";

import { updateMyClientPortionNote } from "@/app/client/actions";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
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
// admin editor, plus this note as a read-only aside there. Every handler
// stops propagation — this cell sits inside a row that toggles selection on
// click anywhere else in it, and editing porce shouldn't also flip that.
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
      <div
        className="flex min-w-0 items-center gap-1"
        onClick={(e) => e.stopPropagation()}
      >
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

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      className="group flex min-w-0 items-center gap-1"
    >
      <span className="truncate">{clientNote || computedNote}</span>
      <Pencil className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
    </button>
  );
}

const MACRO_ORDER = ["Sacharidy", "Bílkoviny", "Tuky"];

// Each macro table can run 20-30 rows — showing all of them at once per
// macro (×3) is an endless scroll with no practical use (nobody scans 70
// rows to pick one food). Same fix as mereni/page.tsx's own history list:
// a short visible slice plus a Collapsible "show the rest" toggle, not a
// new disclosure pattern of our own.
const VISIBLE_ITEMS_LIMIT = 5;

// Same parenthetical-category split as the admin editor's FoodNameCell — a
// handful of catalog rows average several foods together (e.g. "Bobule,
// citrusy a peckovice (Meloun vodní, Jahody, ...)") and that detail is
// worth keeping visible but secondary to the short name.
function FoodNameCell({ name }: { name: string }) {
  const match = name.match(/^(.+?)\s*\((.+)\)$/);
  if (!match) {
    return (
      <span className="text-sm font-medium" title={name}>
        {name}
      </span>
    );
  }
  const [, short, detail] = match;
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5" title={name}>
      <span className="text-sm font-medium">{short}</span>
      <span className="truncate text-xs text-muted-foreground italic">({detail})</span>
    </span>
  );
}

// Same card shape as the plan overview's "Jídla dne" rows
// (nutrition-plan.tsx: Card elevated interactive, title + badge on one
// line, a border-t separated caption line below) — not a bespoke row of
// its own. Card's `interactive` prop is purely visual (shadow + hover-lift
// + press), so it works fine wired to a plain onClick toggle instead of a
// Link. "Selected" swaps bg-card for bg-muted (an existing neutral fill
// token, same idea as the admin nav's active pill) rather than inventing a
// new accent — Checkbox's own fill already carries the wine accent.
function FoodRow({
  assignmentId,
  item,
  tier,
  isChecked,
  onToggle,
  portionFor,
}: {
  assignmentId: string;
  item: FoodItem;
  tier: number | "D" | null;
  isChecked: boolean;
  onToggle: (itemId: string, next: boolean) => void;
  portionFor: (item: FoodItem) => string;
}) {
  return (
    <Card
      elevated
      interactive
      onClick={() => onToggle(item.id, !isChecked)}
      className={cn("cursor-pointer", isChecked && "bg-muted")}
    >
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <Checkbox
            checked={isChecked}
            onCheckedChange={(checked) => onToggle(item.id, checked === true)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Vybrat ${item.name}`}
            className="mt-0.5 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <FoodNameCell name={item.name} />
          </div>
          <Badge variant="outline" className="shrink-0">
            {tier ?? "—"}
          </Badge>
        </div>
        <div
          className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-border pt-2 pl-7 text-xs text-muted-foreground"
          onClick={(e) => e.stopPropagation()}
        >
          <PortionCell
            assignmentId={assignmentId}
            foodItemId={item.id}
            computedNote={portionFor(item)}
            clientNote={item.clientPortionNote}
          />
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{item.grams} g</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{item.energyKcal} kcal</span>
        </div>
        {isChecked && tier === "D" && (
          // Same bg-destructive/10 + text-destructive recipe already used
          // for error banners elsewhere (e.g. login page) — not a new color.
          <div
            className="flex items-start gap-1.5 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
            onClick={(e) => e.stopPropagation()}
          >
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Tohle celé je dost — vezmi jen část a zbytek dorovnej jinou
              surovinou ze stejné tabulky.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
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
        const selectedCount = macroItems.filter((item) => selected[item.id]).length;

        // Short visible slice + the rest behind Collapsible (see
        // VISIBLE_ITEMS_LIMIT above) — but anything already selected stays
        // visible even past the cutoff, so applying a favorite that picked
        // a 2nd/3rd-tier food never hides the thing it just checked.
        const headItems = macroItems.slice(0, VISIBLE_ITEMS_LIMIT);
        const tailItems = macroItems.slice(VISIBLE_ITEMS_LIMIT);
        const pinnedFromTail = tailItems.filter((item) => selected[item.id]);
        const visibleItems = [...headItems, ...pinnedFromTail];
        const restItems = tailItems.filter((item) => !selected[item.id]);

        return (
          <AccordionItem key={macro} value={macro}>
            <AccordionTrigger>
              <span className="flex-1 text-left">{macro}</span>
              {selectedCount > 0 && (
                <Badge variant="wine" className="mr-1">
                  {selectedCount}
                </Badge>
              )}
              <span className="text-xs font-normal text-muted-foreground">
                {macroItems.length} surovin
              </span>
            </AccordionTrigger>
            <AccordionPanel>
              <div className="flex flex-col gap-2">
                {visibleItems.map((item) => (
                  <FoodRow
                    key={item.id}
                    assignmentId={assignmentId}
                    item={item}
                    tier={tierFor(item)}
                    isChecked={selected[item.id] ?? false}
                    onToggle={onToggle}
                    portionFor={portionFor}
                  />
                ))}
              </div>
              {restItems.length > 0 && (
                // Panel before Trigger — same reasoning as mereni's own
                // history Collapsible: keeps the rest flowing right under
                // the visible rows instead of the toggle splitting them.
                <Collapsible className="flex flex-col">
                  <CollapsiblePanel>
                    <div className="flex flex-col gap-2 pt-2">
                      {restItems.map((item) => (
                        <FoodRow
                          key={item.id}
                          assignmentId={assignmentId}
                          item={item}
                          tier={tierFor(item)}
                          isChecked={false}
                          onToggle={onToggle}
                          portionFor={portionFor}
                        />
                      ))}
                    </div>
                  </CollapsiblePanel>
                  <CollapsibleTrigger className="group mt-2 flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                    Zobrazit další suroviny ({restItems.length})
                    <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
                  </CollapsibleTrigger>
                </Collapsible>
              )}
            </AccordionPanel>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
