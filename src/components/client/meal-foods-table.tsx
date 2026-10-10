"use client";

import { useRef, useState, useTransition } from "react";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import {
  Beef,
  Check,
  ChevronDownIcon,
  Droplet,
  Flame,
  Pencil,
  Plus,
  Scale,
  TriangleAlert,
  Utensils,
  Wheat,
} from "lucide-react";

import { updateMyClientPortionNote } from "@/app/client/actions";
import { Badge } from "@/components/ui/badge";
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
      <Utensils className="size-3 shrink-0" />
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
// citrusy a peckovice (Meloun vodní, Jahody, ...)"). One line now (the row
// itself is single-line, see FoodRow), so short+detail sit side by side and
// truncate together instead of wrapping to a second line — full name is
// still there on hover via title.
function FoodNameCell({ name }: { name: string }) {
  const match = name.match(/^(.+?)\s*\((.+)\)$/);
  if (!match) {
    return (
      <span className="block truncate text-sm font-medium" title={name}>
        {name}
      </span>
    );
  }
  const [, short, detail] = match;
  return (
    <span className="flex min-w-0 items-baseline gap-1.5 truncate" title={name}>
      <span className="shrink-0 text-sm font-medium">{short}</span>
      <span className="truncate text-xs text-muted-foreground italic">({detail})</span>
    </span>
  );
}

// A plain row, not its own card — the macro panel around it (see
// MealFoodsAccordion below) is already one rounded-2xl bg-card island,
// matching ServicesList's own panel shape (services-list.tsx: the open
// service's photo/details live in one card, not a stack of smaller ones).
// "Selected" fills bg-muted (an existing neutral surface token, same idea
// as the admin nav's active pill) rather than inventing a new accent —
// Checkbox's own fill already carries the wine accent.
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
    <div
      onClick={() => onToggle(item.id, !isChecked)}
      className={cn(
        "flex cursor-pointer flex-col gap-1.5 rounded-xl p-3 transition-colors hover:bg-muted/60",
        isChecked && "bg-muted"
      )}
    >
      {/* One line, everything in it — same pieces as before (icons,
          checkbox, badge), just side by side instead of stacked, so more
          suroviny fit on screen at once. Porce/Gramáž/Energie keep fixed
          widths (same reasoning as before: Porce varies wildly in length,
          "—" vs "6¾ lžíce (syrové)") so they stay aligned down the list
          instead of each shifting the next column sideways. */}
      <div className="flex items-center gap-3">
        <Checkbox
          checked={isChecked}
          onCheckedChange={(checked) => onToggle(item.id, checked === true)}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Vybrat ${item.name}`}
          className="shrink-0"
        />
        <div className="min-w-0 flex-1">
          <FoodNameCell name={item.name} />
        </div>
        <div
          className="hidden w-28 shrink-0 items-center gap-1 text-xs text-muted-foreground sm:flex"
          onClick={(e) => e.stopPropagation()}
        >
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
    </div>
  );
}

const MACRO_ICON: Record<string, typeof Wheat> = {
  Sacharidy: Wheat,
  Bílkoviny: Beef,
  Tuky: Droplet,
};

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
    // Same shell as the public site's ServicesList (services-list.tsx): a
    // flush, hairline-divided trigger list — no per-item box — with an
    // icon-chip that turns wine on open/hover and a "+" → "×" marker,
    // instead of ui/accordion.tsx's generic per-item card. The open panel's
    // content lives in one rounded-2xl bg-card island, same as there.
    <AccordionPrimitive.Root
      multiple
      defaultValue={nonEmptyMacros}
      className="divide-y divide-border/60"
    >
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
        const MacroIcon = MACRO_ICON[macro];

        return (
          <AccordionPrimitive.Item key={macro} value={macro}>
            <AccordionPrimitive.Header>
              <AccordionPrimitive.Trigger className="group/macro flex w-full cursor-pointer items-center gap-4 rounded-lg py-5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
                {/* bg-foreground/text-background here, not bg-wine — on
                    the public site "wine" is still the grayscale
                    placeholder (≈ foreground black), but the client zone's
                    .client-theme gives it a real red (#AD222B) as its
                    actual accent. Using bg-wine here would make this icon
                    red in the app and barely-changed on the web, two
                    different looks from the same class — bg-foreground
                    renders the same neutral black/white everywhere. */}
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground transition-colors group-data-[panel-open]/macro:bg-foreground group-data-[panel-open]/macro:text-background">
                  <MacroIcon className="size-4" strokeWidth={1.5} />
                </span>
                <span className="flex-1 text-lg font-medium tracking-tight">
                  {macro}
                </span>
                {selectedCount > 0 && (
                  <Badge variant="wine">{selectedCount}</Badge>
                )}
                <span className="hidden text-sm text-muted-foreground sm:inline">
                  {macroItems.length} surovin
                </span>
                <span
                  aria-hidden
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-full border border-transparent bg-foreground text-background transition-[transform,background-color,border-color,color] duration-300 ease-out group-data-[panel-open]/macro:rotate-45 group-data-[panel-open]/macro:border-border group-data-[panel-open]/macro:bg-background group-data-[panel-open]/macro:text-foreground"
                >
                  <Plus className="size-4" strokeWidth={2} />
                </span>
              </AccordionPrimitive.Trigger>
            </AccordionPrimitive.Header>

            <AccordionPrimitive.Panel className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height,opacity] duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0">
              <div className="pb-6">
                <div className="flex flex-col gap-1 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:p-4">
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
                  {restItems.length > 0 && (
                    // Panel before Trigger — same reasoning as mereni's own
                    // history Collapsible: keeps the rest flowing right
                    // under the visible rows instead of the toggle
                    // splitting them.
                    <Collapsible className="flex flex-col">
                      <CollapsiblePanel>
                        <div className="flex flex-col gap-1">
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
                      <CollapsibleTrigger className="group mt-1 flex w-fit items-center gap-1.5 px-3 py-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                        Zobrazit další suroviny ({restItems.length})
                        <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
                      </CollapsibleTrigger>
                    </Collapsible>
                  )}
                </div>
              </div>
            </AccordionPrimitive.Panel>
          </AccordionPrimitive.Item>
        );
      })}
    </AccordionPrimitive.Root>
  );
}
