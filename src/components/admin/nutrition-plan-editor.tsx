"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Pencil, TriangleAlert, Wand2 } from "lucide-react";

import {
  addNutritionFoodItem,
  autoFillMealTargetMacro,
  createNutritionFood,
  createNutritionRecipe,
  deleteNutritionFoodItem,
  deleteNutritionMealTarget,
  deleteNutritionPlanMacroHistoryEntry,
  deleteNutritionRecipe,
  saveNutritionMealTargets,
  updateNutritionFoodItem,
  updateNutritionMealTarget,
  updateNutritionPlanMacros,
  updateNutritionRecipe,
} from "@/app/admin/clients/[id]/nutrition-plan/[assignmentId]/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { FormSelect } from "@/components/admin/form-select";
import {
  CepCalculatorFields,
  formatNum,
  MacroRow,
  type MacroCalculatorPrefill,
} from "@/components/admin/macro-calculator";
import { SaveButton } from "@/components/admin/save-button";
import { MacroSplitRing } from "@/components/nutrition-macro-ring";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  NutritionFood,
  NutritionPlanDetail,
  NutritionPlanFoodItemDetail,
  NutritionPlanMacroHistoryRow,
  NutritionRecipe,
} from "@/lib/db/queries/nutrition";
import {
  adjustedProteinTargetG,
  mealMacroTargetGrams,
  PROTEIN_PER_CARB_G,
} from "@/lib/nutrition-autofill";
import { MEAL_ORDER, MEAL_TYPE_ICON } from "@/lib/nutrition-meal-slugs";

const EMPTY_PREFILL: MacroCalculatorPrefill = {
  weightKg: null,
  heightCm: null,
  age: null,
  sex: null,
  ffmKg: null,
};

// Sacharidy first — that's the order the trainer actually fills these in
// (carbs, then protein, then fat last). Drives both the "+ Přidat jídla"
// wizard step 3 formerly and now the "Přidat suroviny" drawer's own
// accordion order below.
const MACRO_ORDER = ["Sacharidy", "Bílkoviny", "Tuky"];

const MACRO_OPTIONS = MACRO_ORDER.map((macro) => ({
  value: macro,
  label: macro,
}));

const ROW_GRID = "grid grid-cols-[1fr_4.5rem_10rem_6.5rem_7.5rem_2rem] gap-2";

type FoodOption = { value: string; label: string; macro: string };

function FoodCombobox({ foods }: { foods: NutritionFood[] }) {
  const options: FoodOption[] = foods.map((f) => ({
    value: f.id,
    label: f.name,
    macro: f.macro,
  }));
  const [selected, setSelected] = useState<FoodOption | null>(null);

  return (
    <>
      <input type="hidden" name="foodId" value={selected?.value ?? ""} />
      <Combobox
        items={options}
        value={selected}
        isItemEqualToValue={(a, b) => a.value === b.value}
        onValueChange={setSelected}
      >
        <ComboboxInput placeholder="Vyber potravinu" className="w-full" />
        <ComboboxContent>
          <ComboboxEmpty>Žádná potravina nenalezena.</ComboboxEmpty>
          <ComboboxList>
            {(item: FoodOption) => (
              <ComboboxItem key={item.value} value={item}>
                {item.label}{" "}
                <span className="text-muted-foreground">· {item.macro}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </>
  );
}

function NewFoodForm({
  assignmentId,
  mealTargetId,
}: {
  assignmentId: string;
  mealTargetId: string;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-fit"
        onClick={() => setOpen(true)}
      >
        + Nová potravina do katalogu
      </Button>
    );
  }

  return (
    <form
      action={createNutritionFood.bind(null, assignmentId, mealTargetId)}
      className="flex items-end gap-2 rounded-lg border border-dashed border-border p-2"
    >
      <div className="flex flex-1 flex-col gap-1">
        <Label className="text-xs">Název</Label>
        <Input name="name" placeholder="Kuřecí prsa" required />
      </div>
      <div className="flex w-36 flex-col gap-1">
        <Label className="text-xs">Makroživina</Label>
        <FormSelect name="macro" placeholder="Vyber" options={MACRO_OPTIONS} />
      </div>
      <Button type="submit" size="sm" variant="outline">
        Přidat do katalogu
      </Button>
    </form>
  );
}

// Every field in a row shares one form; the whole row saves at once when
// focus leaves it (not on every single field's blur), so a provider can
// tab through score/porce/gramáž/energie and only trigger one save.
// Some catalog entries are a category average rather than one specific
// food (e.g. "Bobule, citrusy a peckovice (Meloun vodní, Jahody, ...)" —
// see nutrition_foods seed) — the parenthetical is what's actually being
// averaged together, worth keeping visible but clearly secondary to the
// short category name it's attached to. Falls back to a single plain line
// for every ordinary (non-parenthetical) food name.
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

function FoodItemRow({
  assignmentId,
  item,
}: {
  assignmentId: string;
  item: NutritionPlanFoodItemDetail;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const isIncomplete = item.grams === 0;

  return (
    <form
      ref={formRef}
      action={updateNutritionFoodItem.bind(null, assignmentId, item.id)}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && formRef.current?.contains(next)) return;
        formRef.current?.requestSubmit();
      }}
      className={`${ROW_GRID} items-center px-1 py-1.5 transition-colors hover:bg-muted/30 ${isIncomplete ? "bg-muted/30" : ""}`}
    >
      <FoodNameCell name={item.foodName} />
      <Input
        name="score"
        type="number"
        min="0"
        defaultValue={item.score ?? ""}
        className="h-8"
      />
      <Input
        name="portionNote"
        defaultValue={item.portionNote ?? ""}
        placeholder="1 hrst"
        className="h-8"
      />
      <InputGroup className="h-8">
        <InputGroupInput name="grams" type="number" min="0" defaultValue={item.grams} />
        <InputGroupAddon align="inline-end">
          <InputGroupText>g</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup className="h-8">
        <InputGroupInput
          name="energyKcal"
          type="number"
          min="0"
          defaultValue={item.energyKcal}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText>kcal</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <DeleteIconButton
        label="Smazat potravinu"
        confirmMessage="Smazat tuto potravinu z jídla?"
        onDelete={() => deleteNutritionFoodItem(assignmentId, item.id)}
      />
    </form>
  );
}

// Bulk-computes grams/kcal for every food in this macro section, sized so
// that EACH food on its own would supply exactly this jídlo's target for
// that macro (see nutrition-autofill.ts) — an alternative to filling in
// ~20-30 rows by hand. Sits right on the accordion header, next to the
// "Sacharidy · 97 g" target it's computing against. Server-side defaults
// the "cílové skóre" (the exchange-unit divisor) to 1 when the trainer
// hasn't set one explicitly, so this works immediately without that
// optional field being filled in first.
function AutoFillButton({
  assignmentId,
  mealTargetId,
  macro,
  disabled,
}: {
  assignmentId: string;
  mealTargetId: string;
  macro: string;
  disabled: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled || pending}
      onClick={() =>
        startTransition(() =>
          autoFillMealTargetMacro(assignmentId, mealTargetId, macro)
        )
      }
    >
      <Wand2 className="size-3.5" />
      {pending ? "Počítám…" : "Dopočítat"}
    </Button>
  );
}

// null = catalog order (sort_order). Cycles null -> desc -> asc -> null.
type EnergySort = "asc" | "desc" | null;

function EnergySortHeaderButton({
  sort,
  onCycle,
}: {
  sort: EnergySort;
  onCycle: () => void;
}) {
  const Icon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onCycle}
      className={`flex items-center gap-1 ${sort ? "text-foreground" : "hover:text-foreground"}`}
    >
      Energie
      <Icon className="size-3.5" />
    </button>
  );
}

function MacroSection({
  assignmentId,
  mealTargetId,
  macro,
  targetGrams,
  carbTargetGrams,
  items,
}: {
  assignmentId: string;
  mealTargetId: string;
  macro: string;
  // This jídlo's own target for this macro (from MealMacroEditor, on the
  // page) — shown right on the accordion header so it's visible before
  // even opening the section, not just once you're deep in the food table.
  targetGrams: number | null;
  // Only meaningful for macro === "Bílkoviny" — this jídlo's Sacharidy
  // target, used to net out the protein that already comes along with its
  // carb foods (see adjustedProteinTargetG). Ignored otherwise.
  carbTargetGrams: number | null;
  items: NutritionPlanFoodItemDetail[];
}) {
  const [energySort, setEnergySort] = useState<EnergySort>(null);
  const filledCount = items.filter((item) => item.grams > 0).length;
  const isComplete = items.length > 0 && filledCount === items.length;
  const sortedItems =
    energySort === null
      ? items
      : [...items].sort((a, b) =>
          energySort === "asc"
            ? a.energyKcal - b.energyKcal
            : b.energyKcal - a.energyKcal
        );

  // The number "Dopočítat" actually targets — for Bílkoviny this is the raw
  // target minus what the meal's Sacharidy foods already deliver for free.
  const effectiveTargetGrams =
    macro === "Bílkoviny" ? adjustedProteinTargetG(targetGrams, carbTargetGrams) : targetGrams;

  return (
    <AccordionItem value={macro}>
      <AccordionTrigger
        actions={
          effectiveTargetGrams !== null && effectiveTargetGrams > 0 && items.length > 0 ? (
            <AutoFillButton
              assignmentId={assignmentId}
              mealTargetId={mealTargetId}
              macro={macro}
              disabled={filledCount === items.length}
            />
          ) : undefined
        }
      >
        <span className="flex flex-1 flex-col items-start text-left">
          <span>
            {macro}
            {targetGrams !== null && (
              <span className="ml-1.5 font-normal text-muted-foreground">
                · {formatNum(effectiveTargetGrams ?? targetGrams, 0)} g
              </span>
            )}
          </span>
          {macro === "Bílkoviny" && targetGrams !== null && !!carbTargetGrams && (
            <span className="text-xs font-normal text-muted-foreground">
              {formatNum(targetGrams, 0)} − {formatNum(carbTargetGrams, 0)}×{PROTEIN_PER_CARB_G}
              {" (bílkoviny ze sacharidů) = "}
              {formatNum(effectiveTargetGrams ?? 0, 0)} g
            </span>
          )}
        </span>
        <span className="flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
          {isComplete && <Check className="size-3.5 shrink-0" strokeWidth={2} />}
          {items.length > 0 ? `${filledCount}/${items.length} vyplněno` : "Žádná potravina"}
        </span>
      </AccordionTrigger>
      <AccordionPanel>
        <div className="flex flex-col gap-2">
          {items.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-border">
              <div className="min-w-[34rem]">
                <div className={`${ROW_GRID} items-center border-b border-border bg-muted/50 px-1 py-1.5 text-xs text-muted-foreground`}>
                  <span>Potravina</span>
                  <span>Skóre</span>
                  <span>Porce</span>
                  <span>Gramáž</span>
                  <EnergySortHeaderButton
                    sort={energySort}
                    onCycle={() =>
                      setEnergySort((prev) =>
                        prev === null ? "desc" : prev === "desc" ? "asc" : null
                      )
                    }
                  />
                  <span />
                </div>
                <div className="divide-y divide-border">
                  {sortedItems.map((item) => (
                    // Row fields are uncontrolled (defaultValue) so a user's own
                    // typing/blur-save never fights a re-render. But that means an
                    // EXTERNAL update — "Dopočítat gramáž" writing score/grams/kcal
                    // for this same row without going through its own form — never
                    // shows up, since React reuses the existing input node on a
                    // key={item.id}-only remount and defaultValue is only applied
                    // once, at mount. Folding the values into the key forces a
                    // remount (and a fresh defaultValue) exactly when they change
                    // from outside this row.
                    <FoodItemRow
                      key={`${item.id}:${item.score}:${item.grams}:${item.energyKcal}`}
                      assignmentId={assignmentId}
                      item={item}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="px-1 py-2 text-sm text-muted-foreground">
              Žádná potravina této makroživiny v katalogu.
            </p>
          )}
        </div>
      </AccordionPanel>
    </AccordionItem>
  );
}

function FoodItemsSection({
  assignmentId,
  mealTargetId,
  macroTargetGrams,
  foods,
  foodItems,
}: {
  assignmentId: string;
  mealTargetId: string;
  // This jídlo's own macro split (target.proteinG/carbG/fatG, keyed by the
  // same macro names used throughout this file) — shown on each accordion
  // header, see MacroSection.
  macroTargetGrams: Record<string, number | null>;
  foods: NutritionFood[];
  foodItems: NutritionPlanFoodItemDetail[];
}) {
  const byMacro = new Map<string, NutritionPlanFoodItemDetail[]>();
  for (const macro of MACRO_ORDER) byMacro.set(macro, []);
  for (const item of foodItems) {
    const list = byMacro.get(item.macro) ?? [];
    list.push(item);
    byMacro.set(item.macro, list);
  }

  const presentFoodIds = new Set(foodItems.map((item) => item.foodId));
  const missingFoods = foods.filter((food) => !presentFoodIds.has(food.id));

  // Only auto-expand sections that still need work — a macro that's fully
  // filled in stays collapsed behind its "N/N vyplněno" count instead of
  // pushing ~20-30 rows onto the screen the moment the drawer opens.
  const defaultOpenMacros = MACRO_ORDER.filter((macro) => {
    const items = byMacro.get(macro) ?? [];
    return items.some((item) => item.grams === 0);
  });

  return (
    <div className="flex flex-col gap-4">
      <Accordion multiple defaultValue={defaultOpenMacros} className="flex flex-col gap-3">
        {MACRO_ORDER.map((macro) => (
          <MacroSection
            key={macro}
            assignmentId={assignmentId}
            mealTargetId={mealTargetId}
            macro={macro}
            targetGrams={macroTargetGrams[macro] ?? null}
            carbTargetGrams={macroTargetGrams["Sacharidy"] ?? null}
            items={byMacro.get(macro) ?? []}
          />
        ))}
      </Accordion>

      {missingFoods.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger
            render={<Button type="button" variant="ghost" size="sm" className="w-fit" />}
          >
            + Přidat potravinu zpět z katalogu ({missingFoods.length})
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <form
              key={foodItems.length}
              action={addNutritionFoodItem.bind(null, assignmentId, mealTargetId)}
              className="flex items-end gap-2 pt-2"
            >
              <div className="min-w-48 flex-1">
                <FoodCombobox foods={missingFoods} />
              </div>
              <Button type="submit" size="sm" variant="outline">
                + Přidat
              </Button>
            </form>
          </CollapsiblePanel>
        </Collapsible>
      )}

      <NewFoodForm assignmentId={assignmentId} mealTargetId={mealTargetId} />
    </div>
  );
}

// Same "form saves on blur" pattern as FoodItemRow — a short recipe is just
// a name and a couple sentences, so a full add/edit dialog would be
// overkill for it.
function RecipeRow({
  assignmentId,
  recipe,
}: {
  assignmentId: string;
  recipe: NutritionRecipe;
}) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={updateNutritionRecipe.bind(null, assignmentId, recipe.id)}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && formRef.current?.contains(next)) return;
        formRef.current?.requestSubmit();
      }}
      className="flex flex-col gap-2 rounded-lg border border-border p-2.5"
    >
      <div className="flex items-start gap-2">
        <Input
          name="name"
          defaultValue={recipe.name}
          placeholder="Název"
          className="h-8 flex-1 font-medium"
        />
        <DeleteIconButton
          label="Smazat příklad"
          confirmMessage="Smazat tento příklad jídla? Zmizí ze všech klientských plánů s tímto typem jídla."
          onDelete={() => deleteNutritionRecipe(assignmentId, recipe.id)}
        />
      </div>
      <Textarea
        name="description"
        defaultValue={recipe.description}
        placeholder="Suroviny a množství, krátce"
        rows={2}
        className="text-sm"
      />
    </form>
  );
}

function NewRecipeForm({
  assignmentId,
  mealType,
}: {
  assignmentId: string;
  mealType: string;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-fit"
        onClick={() => setOpen(true)}
      >
        + Přidat příklad jídla
      </Button>
    );
  }

  return (
    <form
      action={async (formData) => {
        await createNutritionRecipe(assignmentId, mealType, formData);
        setOpen(false);
      }}
      className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-2.5"
    >
      <Input name="name" placeholder="Název, např. Ovesná kaše s tvarohem" required />
      <Textarea
        name="description"
        placeholder="Suroviny a množství, krátce"
        rows={2}
        required
      />
      <Button type="submit" size="sm" variant="outline" className="w-fit">
        Přidat
      </Button>
    </form>
  );
}

// Shown to every client whose plan has this meal type (see the client
// zone's "Příklady jídel" on the meal page) — a shared catalog keyed by
// mealType, grown in place the same way FoodItemsSection's own "+ Nová
// potravina do katalogu" grows nutrition_foods.
function RecipeExamplesSection({
  assignmentId,
  mealType,
  recipes,
}: {
  assignmentId: string;
  mealType: string;
  recipes: NutritionRecipe[];
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <h3 className="text-sm font-medium text-foreground">Příklady jídel</h3>
      {recipes.length > 0 ? (
        <div className="flex flex-col gap-2">
          {recipes.map((recipe) => (
            <RecipeRow
              key={`${recipe.id}:${recipe.name}:${recipe.description}`}
              assignmentId={assignmentId}
              recipe={recipe}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Zatím žádný příklad — klienti ho uvidí na stránce tohoto jídla.
        </p>
      )}
      <NewRecipeForm assignmentId={assignmentId} mealType={mealType} />
    </div>
  );
}

// The food-scoring table can run to 50-60+ rows across all three macros
// (every meal starts pre-seeded with the whole catalog — see
// addNutritionMealTargets) — far more than a meal row on the plan page
// should show inline. Opening it in its own drawer keeps that long,
// independently-scrolling table out of the page's own scroll entirely,
// same "drill into a focused panel" pattern the rest of admin now uses
// for editing.
// Only reachable from MealFoodsDrawer's own pencil toggle — the pctOfDaily/
// makra a meal target got at creation time (AddMealsWizard) had no way to
// be revisited afterward until this existed. Same % ↔ g contract as the
// wizard's own step 3 (MealMacroFieldRow, reused as-is) and the same
// "součet energie jídla ≠ 100 %" TriangleAlert.
// Lives directly on the page now, under each jídlo in the "Jídla" list —
// this used to be AddMealsWizard's step 3, but a whole wizard step per edit
// was overkill and easy to lose track of; now it's always visible right
// where the day-level "Součet maker z chodů" summary already is, so a
// change and its effect on that summary are on the same screen. Auto-saves
// on blur (see MealMacroFieldRow's onBlur) rather than a separate Uložit —
// same "edit in place" contract as the rest of this page. % z CEP itself is
// NOT edited here — that's still AddMealsWizard's job ("Upravit jídla").
function MealMacroEditor({
  assignmentId,
  target,
  mealKcal,
  initiallyExpanded,
  onLiveChange,
}: {
  assignmentId: string;
  target: NutritionPlanDetail["mealTargets"][number];
  mealKcal: number;
  // True only the moment this jídlo comes fresh out of AddMealsWizard (see
  // NutritionPlanEditor's lastWizardMealTypes) — an already-set-up jídlo
  // reopened later (or after its own Uložit/Zrušit) keeps its own expanded
  // state regardless of this, since only the *initial* mount reads it.
  initiallyExpanded: boolean;
  // Fires on every edit (not just blur/save) with whatever's currently
  // typed, so the page-level "Součet maker z chodů" can track it live —
  // same idea as the %↔g recompute within this one jídlo, just one level
  // up. See NutritionPlanEditor's liveMacros.
  onLiveChange: (macros: { proteinG: number; carbG: number; fatG: number }) => void;
}) {
  // Always mounted (even collapsed, see the early return below) so this
  // stays the one source of truth for the jídlo's in-progress macros
  // between expand/collapse toggles.
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [proteinG, setProteinG] = useState(target.proteinG ?? 0);
  const [carbG, setCarbG] = useState(target.carbG ?? 0);
  const [fatG, setFatG] = useState(target.fatG ?? 0);
  const [requiredScore, setRequiredScore] = useState(
    target.requiredScore !== null ? String(target.requiredScore) : ""
  );
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    onLiveChange({ proteinG, carbG, fatG });
    // onLiveChange itself isn't stable across renders (defined inline by
    // the parent) and including it would refire this on every unrelated
    // parent render — only the three macro values actually matter here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proteinG, carbG, fatG]);

  const totalPercent =
    mealKcal > 0 ? ((proteinG * 4 + carbG * 4 + fatG * 9) * 100) / mealKcal : 100;
  const totalPercentOff = Math.abs(totalPercent - 100) > 0.5;

  function save() {
    startTransition(async () => {
      await updateNutritionMealTarget(assignmentId, target.id, {
        pctOfDaily: target.pctOfDaily,
        proteinG: Math.round(proteinG),
        carbG: Math.round(carbG),
        fatG: Math.round(fatG),
        requiredScore:
          requiredScore && Number(requiredScore) > 0
            ? Math.round(Number(requiredScore))
            : null,
      });
      setExpanded(false);
    });
  }

  // Discard whatever was typed, back to the last-saved values — otherwise
  // re-expanding after "Zrušit" would show the abandoned draft instead of
  // what's actually saved.
  function cancel() {
    setProteinG(target.proteinG ?? 0);
    setCarbG(target.carbG ?? 0);
    setFatG(target.fatG ?? 0);
    setRequiredScore(target.requiredScore !== null ? String(target.requiredScore) : "");
    setExpanded(false);
  }

  // Returns to collapsed after Uložit/Zrušit, and starts collapsed on a
  // fresh page load for any jídlo that was already set up before — so
  // leaving and coming back to this page doesn't re-expand everything.
  // The one exception is initiallyExpanded (a jídlo fresh out of the
  // wizard). Click the row to reopen it.
  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="flex items-center gap-1.5 border-t border-border pt-3 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <span className="tabular-nums">
          B: {formatNum(proteinG, 0)} g · S: {formatNum(carbG, 0)} g · T: {formatNum(fatG, 0)} g
        </span>
        {totalPercentOff && (
          <span
            className="flex items-center gap-1 text-destructive"
            title={`Součet ${formatNum(totalPercent, 0)} % energie jídla — mělo by být 100 %`}
          >
            <TriangleAlert className="size-3.5" />
            {formatNum(totalPercent, 0)} %
          </span>
        )}
        <span className="ml-auto underline decoration-dotted">Upravit</span>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        Rozpis makroživin
        {totalPercentOff && (
          <span
            className="flex items-center gap-1 text-destructive"
            title={`Součet ${formatNum(totalPercent, 0)} % energie jídla — mělo by být 100 %`}
          >
            <TriangleAlert className="size-3.5" />
            {formatNum(totalPercent, 0)} %
          </span>
        )}
      </p>
      <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-x-2 gap-y-2">
        <span />
        <span className="text-center text-xs text-muted-foreground">% energie</span>
        <span className="text-center text-xs text-muted-foreground">g</span>
        <MealMacroFieldRow label="Bílkoviny" kcalPerG={4} grams={proteinG} onGramsChange={setProteinG} mealKcal={mealKcal} />
        <MealMacroFieldRow label="Sacharidy" kcalPerG={4} grams={carbG} onGramsChange={setCarbG} mealKcal={mealKcal} />
        <MealMacroFieldRow label="Tuky" kcalPerG={9} grams={fatG} onGramsChange={setFatG} mealKcal={mealKcal} />
      </div>
      <div className="flex flex-col gap-1">
        <Label className="text-xs text-muted-foreground">Cílové skóre (nepovinné)</Label>
        <Input
          type="number"
          min="0"
          value={requiredScore}
          onChange={(e) => setRequiredScore(e.target.value)}
          className="h-8 w-32"
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={cancel}>
          Zrušit
        </Button>
        <Button type="button" size="sm" disabled={pending} onClick={save}>
          {pending ? "Ukládám…" : "Uložit"}
        </Button>
      </div>
    </div>
  );
}

function MealFoodsDrawer({
  assignmentId,
  target,
  foods,
  recipes,
}: {
  assignmentId: string;
  target: NutritionPlanDetail["mealTargets"][number];
  foods: NutritionFood[];
  recipes: NutritionRecipe[];
}) {
  const [open, setOpen] = useState(false);
  const Icon = MEAL_TYPE_ICON[target.mealType];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        Přidat suroviny
      </DialogTrigger>
      {/* Wider than a typical admin drawer — the food table's "Potravina"
          column needs the room, otherwise every longer food name truncates. */}
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <div className="flex items-center gap-2 pr-8">
            {Icon && <Icon className="size-4.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />}
            <DialogTitle className="flex-1">{target.mealType}</DialogTitle>
            <Badge variant="outline">{target.pctOfDaily}% CEP</Badge>
            {target.requiredScore !== null && (
              <Badge variant="wine">skóre {target.requiredScore}</Badge>
            )}
          </div>
        </DialogHeader>
        <FoodItemsSection
          assignmentId={assignmentId}
          mealTargetId={target.id}
          macroTargetGrams={{
            Bílkoviny: target.proteinG,
            Sacharidy: target.carbG,
            Tuky: target.fatG,
          }}
          foods={foods}
          foodItems={target.foodItems}
        />
        <RecipeExamplesSection
          assignmentId={assignmentId}
          mealType={target.mealType}
          recipes={recipes}
        />
      </DialogContent>
    </Dialog>
  );
}

function MealTargetRow({
  assignmentId,
  target,
  foods,
  recipes,
  dailyKcal,
  initiallyExpanded,
  onLiveMacroChange,
}: {
  assignmentId: string;
  target: NutritionPlanDetail["mealTargets"][number];
  foods: NutritionFood[];
  recipes: NutritionRecipe[];
  dailyKcal: number;
  initiallyExpanded: boolean;
  onLiveMacroChange: (macros: { proteinG: number; carbG: number; fatG: number }) => void;
}) {
  const Icon = MEAL_TYPE_ICON[target.mealType];
  const totalItems = target.foodItems.length;
  const filledItems = target.foodItems.filter((item) => item.grams > 0).length;
  const mealKcal = (dailyKcal * target.pctOfDaily) / 100;

  return (
    <Card elevated>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            {Icon && <Icon className="size-4.5" strokeWidth={1.75} />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-medium">{target.mealType}</span>
            <span className="text-xs text-muted-foreground">
              {totalItems > 0 ? `${filledItems}/${totalItems} vyplněno` : "Zatím žádná potravina"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline">
              {target.pctOfDaily}% CEP · {Math.round(mealKcal)} kcal
            </Badge>
          </div>
          <MealFoodsDrawer assignmentId={assignmentId} target={target} foods={foods} recipes={recipes} />
          <DeleteIconButton
            label="Smazat jídlo"
            confirmMessage="Smazat toto jídlo i všechny jeho potraviny?"
            onDelete={() => deleteNutritionMealTarget(assignmentId, target.id)}
          />
        </div>

        <MealMacroEditor
          assignmentId={assignmentId}
          target={target}
          mealKcal={mealKcal}
          initiallyExpanded={initiallyExpanded}
          onLiveChange={onLiveMacroChange}
        />
      </CardContent>
    </Card>
  );
}

// Each meal target's "% z CEP" is only checked against 0–100 individually
// (see the pctOfDaily input's own min/max) — nothing anywhere sums them
// across the whole plan, so it's easy to end up with meals that only cover
// part of the day (or double-book calories past 100%) with no indication
// anything's off. This is purely a read-only heads-up, not a hard block —
// an admin building the plan meal-by-meal will legitimately sit under 100%
// until the last one is added. Same TriangleAlert-based vocabulary as the
// macro calculator's own "součet sedí na 100 %" check (macro-calculator.tsx)
// so both places read as one consistent language.
function MealAllocationSummary({ mealTargets }: { mealTargets: { pctOfDaily: number }[] }) {
  const total = mealTargets.reduce((sum, target) => sum + target.pctOfDaily, 0);
  const isComplete = Math.abs(total - 100) <= 0.5;

  return (
    <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
      <span>Rozdělení CEP mezi jídly</span>
      {isComplete ? (
        <span className="font-medium tabular-nums text-foreground">{total} % z 100 %</span>
      ) : (
        <span
          className="flex items-center gap-1 font-medium tabular-nums text-destructive"
          title={total < 100 ? "Chybí jídlo" : "Přetéká přes 100 %"}
        >
          <TriangleAlert className="size-3.5" />
          {total} % z 100 %
        </span>
      )}
    </div>
  );
}

// A meal target's own proteinG/carbG/fatG (set in AddMealsWizard, editable
// afterward via MealSplitEditForm) can drift from the day's actual
// proteinG/carbG/fatG targets — nothing enforced that they'd add back up.
// Same read-only-heads-up TriangleAlert language as MealAllocationSummary
// just above, one macro at a time.
function MacroReconciliationChip({
  label,
  sum,
  target,
}: {
  label: string;
  sum: number;
  target: number;
}) {
  // sum arrives raw while a MealMacroEditor is still open (the live %↔g
  // recompute isn't rounded on every keystroke, same reasoning as the g
  // field's own display) — round only here, for this chip's own display
  // and its off-by-more-than-1g check, same as what actually gets saved
  // (Math.round in MealMacroEditor's save()).
  const roundedSum = Math.round(sum);
  const isOff = Math.abs(roundedSum - target) > 1;
  return (
    <span className="flex items-center gap-1">
      {label}
      {isOff ? (
        <span
          className="flex items-center gap-1 font-medium tabular-nums text-destructive"
          title={`Součet z chodů je ${roundedSum} g — cíl je ${target} g`}
        >
          <TriangleAlert className="size-3.5" />
          {roundedSum}/{target} g
        </span>
      ) : (
        <span className="font-medium tabular-nums text-foreground">
          {roundedSum}/{target} g
        </span>
      )}
    </span>
  );
}

function MealMacroReconciliationSummary({
  mealTargets,
  liveMacros,
  plan,
}: {
  mealTargets: { id: string; proteinG: number | null; carbG: number | null; fatG: number | null }[];
  // Per-jídlo macros as currently typed, not yet saved — see
  // NutritionPlanEditor/MealMacroEditor's onLiveChange. Falls back to the
  // target's own last-saved values for any jídlo not (yet) reported here.
  liveMacros: Record<string, { proteinG: number; carbG: number; fatG: number }>;
  plan: Pick<NutritionPlanDetail, "proteinG" | "carbG" | "fatG">;
}) {
  const sums = mealTargets.reduce<{ proteinG: number; carbG: number; fatG: number }>(
    (acc, t) => {
      const live = liveMacros[t.id];
      return {
        proteinG: acc.proteinG + (live ? live.proteinG : t.proteinG ?? 0),
        carbG: acc.carbG + (live ? live.carbG : t.carbG ?? 0),
        fatG: acc.fatG + (live ? live.fatG : t.fatG ?? 0),
      };
    },
    { proteinG: 0, carbG: 0, fatG: 0 }
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
      <span>Součet maker z chodů</span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <MacroReconciliationChip label="Bílkoviny" sum={sums.proteinG} target={plan.proteinG} />
        <MacroReconciliationChip label="Sacharidy" sum={sums.carbG} target={plan.carbG} />
        <MacroReconciliationChip label="Tuky" sum={sums.fatG} target={plan.fatG} />
      </div>
    </div>
  );
}

type MealDraftState = {
  pctOfDaily: string;
  proteinG: number;
  carbG: number;
  fatG: number;
  requiredScore: string;
};

// Step 3's per-macro row — same "% ↔ g, editing either solves the other"
// contract as MacroRow (macro-calculator.tsx), but scoped to one jídlo's own
// share of the day's kcal instead of the whole CEP, and without the g/kg
// columns (those only make sense against a full day's target).
function MealMacroFieldRow({
  label,
  kcalPerG,
  grams,
  onGramsChange,
  mealKcal,
  onBlur,
}: {
  label: string;
  kcalPerG: number;
  grams: number;
  onGramsChange: (grams: number) => void;
  mealKcal: number;
  // Fires on either field losing focus — used by MealMacroEditor to
  // auto-save without a round-trip on every keystroke.
  onBlur?: () => void;
}) {
  const percent = mealKcal > 0 ? (grams * kcalPerG * 100) / mealKcal : 0;

  return (
    <>
      <span className="self-center text-sm font-medium text-foreground">{label}</span>
      <Input
        type="number"
        inputMode="decimal"
        value={formatNum(percent, 0)}
        onChange={(e) =>
          mealKcal > 0 &&
          onGramsChange(((Number(e.target.value) || 0) / 100) * (mealKcal / kcalPerG))
        }
        onBlur={onBlur}
      />
      <Input
        type="number"
        inputMode="decimal"
        value={formatNum(grams, 0)}
        onChange={(e) => onGramsChange(Number(e.target.value) || 0)}
        onBlur={onBlur}
      />
    </>
  );
}

// Replaces the old one-meal-at-a-time AddMealTargetDrawer: first pick which
// jídla to plan at once (step 1), then split the day's CEP between them
// (step 2, same 100%-sum vykřičník as MealAllocationSummary above), then
// give each jídlo its own macro split instead of inheriting the day's ratio
// uniformly (step 3, same vykřičník again but per jídlo). Also doubles as
// the edit flow for already-planned meals — see hasExistingMeals below —
// since saveNutritionMealTargets reconciles the submitted set against
// whatever already exists either way.
function AddMealsWizard({
  assignmentId,
  plan,
  desiredMealTypes,
  onSaved,
}: {
  assignmentId: string;
  plan: Pick<NutritionPlanDetail, "dailyKcal" | "proteinG" | "carbG" | "fatG" | "mealTargets">;
  // From the client's intake questionnaire ("Která jídla bys chtěl/a mít
  // zařazené v jídelníčku?") — seeds step 1's checkboxes on first-time setup
  // (no meal targets yet) so the trainer doesn't have to re-pick what the
  // client already told us, while staying fully editable (add/remove any
  // chod). Once meals exist, step 1 seeds from THOSE instead — see
  // hasExistingMeals.
  desiredMealTypes: string[];
  // Fires right after a successful save with every mealType that was just
  // submitted — lets the page start a freshly-created jídlo's
  // MealMacroEditor expanded (see NutritionPlanEditor's lastWizardMealTypes)
  // instead of collapsed like an already-set-up one.
  onSaved: (mealTypes: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const hasExistingMeals = plan.mealTargets.length > 0;
  const plannedMealTypes = new Set(plan.mealTargets.map((t) => t.mealType));

  function initialSelected() {
    return hasExistingMeals
      ? new Set(plannedMealTypes)
      : new Set(desiredMealTypes.filter((mealType) => !plannedMealTypes.has(mealType)));
  }

  // Existing meals seed their real current split, not a fresh default — so
  // opening "Upravit jídla" shows what's actually saved, ready to tweak.
  function initialDrafts(): Record<string, MealDraftState> {
    const result: Record<string, MealDraftState> = {};
    for (const target of plan.mealTargets) {
      result[target.mealType] = {
        pctOfDaily: String(target.pctOfDaily),
        proteinG: target.proteinG ?? 0,
        carbG: target.carbG ?? 0,
        fatG: target.fatG ?? 0,
        requiredScore: target.requiredScore !== null ? String(target.requiredScore) : "",
      };
    }
    return result;
  }

  const [selected, setSelected] = useState<Set<string>>(initialSelected);
  const [drafts, setDrafts] = useState<Record<string, MealDraftState>>(initialDrafts);
  const [pending, startTransition] = useTransition();

  const selectedTypes = MEAL_ORDER.filter((mealType) => selected.has(mealType));

  function toggleType(mealType: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(mealType);
      else next.delete(mealType);
      return next;
    });
  }

  const emptyDraft: MealDraftState = {
    pctOfDaily: "",
    proteinG: 0,
    carbG: 0,
    fatG: 0,
    requiredScore: "",
  };

  function updateDraft(mealType: string, patch: Partial<MealDraftState>) {
    setDrafts((prev) => ({
      ...prev,
      [mealType]: { ...emptyDraft, ...prev[mealType], ...patch },
    }));
  }

  function reset() {
    setStep(1);
    setSelected(initialSelected());
    setDrafts(initialDrafts());
  }

  const pctTotal = selectedTypes.reduce(
    (sum, mealType) => sum + (Number(drafts[mealType]?.pctOfDaily) || 0),
    0
  );
  const pctComplete = Math.abs(pctTotal - 100) <= 0.5;
  const canLeaveStep2 = selectedTypes.every(
    (mealType) => (Number(drafts[mealType]?.pctOfDaily) || 0) > 0
  );

  // The macro breakdown itself is no longer part of this wizard (see
  // MealMacroEditor on the page, under "Jídla") — this wizard only picks
  // which chody exist and their % z CEP. A newly-picked jídlo (nothing
  // drafted yet) still needs *some* starting macros though, so it seeds
  // from the day's own ratio applied to its % z CEP (mealMacroTargetGrams),
  // same as before — the trainer fine-tunes it afterward inline on the
  // page. A jídlo that already existed keeps whatever's already saved
  // (drafts[mealType] was pre-filled from it in initialDrafts) completely
  // untouched — changing just the % here must not clobber macros already
  // fine-tuned on the page.
  function submit() {
    const drafted = selectedTypes.map((mealType) => {
      const draft = drafts[mealType];
      const pctOfDaily = Math.round(Number(draft?.pctOfDaily) || 0);
      const hasDraftedMacros = !!(draft?.proteinG || draft?.carbG || draft?.fatG);
      return {
        mealType,
        pctOfDaily,
        proteinG: Math.round(
          hasDraftedMacros ? draft!.proteinG : mealMacroTargetGrams("Bílkoviny", plan, pctOfDaily)
        ),
        carbG: Math.round(
          hasDraftedMacros ? draft!.carbG : mealMacroTargetGrams("Sacharidy", plan, pctOfDaily)
        ),
        fatG: Math.round(
          hasDraftedMacros ? draft!.fatG : mealMacroTargetGrams("Tuky", plan, pctOfDaily)
        ),
        requiredScore:
          draft?.requiredScore && Number(draft.requiredScore) > 0
            ? Math.round(Number(draft.requiredScore))
            : null,
      };
    });
    startTransition(async () => {
      await saveNutritionMealTargets(assignmentId, drafted);
      onSaved(selectedTypes);
      setOpen(false);
      reset();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button size="sm" />}>
        {hasExistingMeals ? "Upravit jídla" : "+ Přidat jídla"}
      </DialogTrigger>
      {/* No width override — the shared drawer default (~third of the page,
          see drawer.tsx) matches every other admin drawer; this one used to
          override down to a narrower sm:max-w-lg for no real reason. */}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {step === 1 && "Která jídla naplánovat?"}
            {step === 2 && "Rozdělení CEP do jednotlivých chodů"}
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="flex flex-col gap-2">
            {MEAL_ORDER.map((mealType) => {
              const Icon = MEAL_TYPE_ICON[mealType];
              return (
                <label
                  key={mealType}
                  className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <Checkbox
                    checked={selected.has(mealType)}
                    onCheckedChange={(checked) => toggleType(mealType, checked === true)}
                  />
                  {Icon && <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} />}
                  {mealType}
                </label>
              );
            })}
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              Součet přes vybraná jídla
              {!pctComplete && (
                <span
                  className="flex items-center gap-1 text-destructive"
                  title={`Součet ${formatNum(pctTotal, 0)} % — mělo by být 100 %`}
                >
                  <TriangleAlert className="size-3.5" />
                  {formatNum(pctTotal, 0)} %
                </span>
              )}
            </p>
            {selectedTypes.map((mealType) => {
              // % ↔ kcal, same "editing either solves the other" contract as
              // MealMacroFieldRow's % ↔ g — pctOfDaily is still the one value
              // actually stored in the draft, kcal is just a derived view of
              // it against plan.dailyKcal.
              const pct = Number(drafts[mealType]?.pctOfDaily) || 0;
              const kcal = (plan.dailyKcal * pct) / 100;

              return (
                <div key={mealType} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 text-sm">{mealType}</span>
                  <InputGroup>
                    <InputGroupInput
                      type="number"
                      min="0"
                      max="100"
                      value={drafts[mealType]?.pctOfDaily ?? ""}
                      onChange={(e) => updateDraft(mealType, { pctOfDaily: e.target.value })}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>%</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  <InputGroup>
                    <InputGroupInput
                      type="number"
                      min="0"
                      value={formatNum(kcal, 0)}
                      onChange={(e) => {
                        const nextKcal = Number(e.target.value) || 0;
                        const nextPct =
                          plan.dailyKcal > 0 ? (nextKcal / plan.dailyKcal) * 100 : 0;
                        // 3 decimals, not 1 — rounding pct too coarsely here
                        // fed back into the kcal field's own derived display
                        // and made it snap away from whatever was just typed
                        // (e.g. typing "4" of "450" briefly showed "3"), since
                        // a 0.1-point pct error is a large swing in kcal for
                        // small numbers. 3 decimals keeps that error well
                        // under 0.5 kcal for any realistic dailyKcal.
                        updateDraft(mealType, { pctOfDaily: formatNum(nextPct, 3) });
                      }}
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>kcal</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                </div>
              );
            })}
          </div>
        )}

        <DialogFooter>
          {step > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((s) => (s - 1) as 1 | 2)}
            >
              Zpět
            </Button>
          )}
          {step === 1 && (
            <Button type="button" disabled={selectedTypes.length === 0} onClick={() => setStep(2)}>
              Pokračovat
            </Button>
          )}
          {step === 2 && (
            <Button type="button" disabled={!canLeaveStep2 || pending} onClick={submit}>
              {pending ? "Ukládám…" : "Přidat jídla"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Setting the daily macro targets is a one-time (or very rare) step, not
// something opened on every visit — the plan's numbers don't move once the
// meals are being built out. So the page shows them read-only by default;
// "Upravit" is the one path into the actual form, same drawer-editing
// pattern as everywhere else in admin now.
// Reopening an existing plan for editing starts with both the CEP and the
// macro-split sections rolled up to a one-line summary (+ pencil) — same
// visual language as the create-flow's calculator (macro-calculator.tsx).
// Expanding CEP shows the exact same Harris-Benedict/Katch-McArdle/PAL/
// deficit table as the create flow (CepCalculatorFields), seeded from the
// client's current measurement data — there's no saved weight/height/age/
// FFM/PAL/deficit chain to replay (nutrition_plans only ever persists the
// final numbers), so it's a fresh calculation each time, not a replay of
// whatever produced the persisted dailyKcal.
function EditDailyTargetsDrawer({
  assignmentId,
  plan,
  weightKg,
  ffmKg,
  macroPrefill,
}: {
  assignmentId: string;
  plan: NutritionPlanDetail;
  // Client's latest InBody reading (weight, and weight − fat mass) — only
  // used for the macro table's g/kg columns; null just disables those two
  // columns (see MacroRow) rather than blocking anything else.
  weightKg: number | null;
  ffmKg: number | null;
  // Feeds the CEP calculator's weight/height/age/sex/FFM inputs; null just
  // starts it blank (same fallback as the create-flow dialog).
  macroPrefill: MacroCalculatorPrefill | null;
}) {
  const [open, setOpen] = useState(false);
  const [cepExpanded, setCepExpanded] = useState(false);
  const [macrosExpanded, setMacrosExpanded] = useState(false);

  const [dailyKcal, setDailyKcal] = useState(String(plan.dailyKcal));
  const [proteinG, setProteinG] = useState(plan.proteinG);
  const [carbG, setCarbG] = useState(plan.carbG);
  const [fatG, setFatG] = useState(plan.fatG);
  const [pal, setPal] = useState(plan.pal);
  const [deficitSurplus, setDeficitSurplus] = useState(plan.deficitSurplus);

  // Seeds the CEP calculator with the PAL/deficit actually used last time
  // (weight/height/age/sex/FFM come from the client's current measurement
  // data instead — see macroPrefill) — so reopening "Upravit CEP" shows the
  // same activity level and deficit/surplus already selected, and the CEP
  // box lights up immediately instead of starting blank.
  const cepPrefill = { ...(macroPrefill ?? EMPTY_PREFILL), pal, deficitSurplus };

  const cep = Number(dailyKcal) || 0;
  const w = weightKg ?? 0;
  const ffm = ffmKg ?? 0;
  const totalMacroPercent = cep > 0 ? ((proteinG * 4 + carbG * 4 + fatG * 9) * 100) / cep : 100;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setCepExpanded(false);
          setMacrosExpanded(false);
        }
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="outline" />}>Upravit</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upravit denní cíle</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await updateNutritionPlanMacros(assignmentId, formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
              e.preventDefault();
            }
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Název</Label>
            <Input id="title" name="title" defaultValue={plan.title} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subtitle">Podtitulek</Label>
            <Input id="subtitle" name="subtitle" defaultValue={plan.subtitle ?? ""} />
          </div>

          <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3">
            {cepExpanded ? (
              <CepCalculatorFields
                prefill={cepPrefill}
                confirmLabel="Použít vypočtené CEP"
                onApply={(result) => {
                  setDailyKcal(String(result.cep));
                  setPal(result.pal);
                  setDeficitSurplus(result.deficitSurplus);
                  setCepExpanded(false);
                }}
              />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">
                  CEP <span className="font-semibold text-foreground">{Math.round(cep)} kcal</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Upravit CEP"
                  onClick={() => setCepExpanded(true)}
                >
                  <Pencil />
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-muted/50 p-3">
            {macrosExpanded ? (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  Rozpis makroživin
                  {Math.abs(totalMacroPercent - 100) > 0.5 && (
                    <span
                      className="flex items-center gap-1 text-destructive"
                      title={`Součet ${formatNum(totalMacroPercent, 0)} % CEP — mělo by být 100 %`}
                    >
                      <TriangleAlert className="size-3.5" />
                      {formatNum(totalMacroPercent, 0)} % CEP
                    </span>
                  )}
                </p>
                <div className="grid grid-cols-[auto_repeat(4,1fr)] items-center gap-x-2 gap-y-2">
                  <span />
                  <span className="text-center text-xs text-muted-foreground">% CEP</span>
                  <span className="text-center text-xs text-muted-foreground">g</span>
                  <span className="text-center text-xs text-muted-foreground">g/kg hmotnosti</span>
                  <span className="text-center text-xs text-muted-foreground">g/kg FFM</span>

                  <MacroRow
                    label="Bílkoviny"
                    kcalPerG={4}
                    grams={proteinG}
                    onGramsChange={setProteinG}
                    cep={cep}
                    weightKg={w}
                    ffmKg={ffm}
                  />
                  <MacroRow
                    label="Sacharidy"
                    kcalPerG={4}
                    grams={carbG}
                    onGramsChange={setCarbG}
                    cep={cep}
                    weightKg={w}
                    ffmKg={ffm}
                  />
                  <MacroRow
                    label="Tuky"
                    kcalPerG={9}
                    grams={fatG}
                    onGramsChange={setFatG}
                    cep={cep}
                    weightKg={w}
                    ffmKg={ffm}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium text-muted-foreground">Rozpis makroživin</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Upravit makroživiny"
                    onClick={() => setMacrosExpanded(true)}
                  >
                    <Pencil />
                  </Button>
                </div>
                <div className="flex flex-col gap-0.5 text-sm text-foreground">
                  <span>
                    Bílkoviny — {formatNum(cep > 0 ? (proteinG * 4 * 100) / cep : 0, 0)} % CEP ·{" "}
                    {proteinG} g
                  </span>
                  <span>
                    Sacharidy — {formatNum(cep > 0 ? (carbG * 4 * 100) / cep : 0, 0)} % CEP · {carbG} g
                  </span>
                  <span>
                    Tuky — {formatNum(cep > 0 ? (fatG * 9 * 100) / cep : 0, 0)} % CEP · {fatG} g
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <div className="rounded-lg border border-dashed border-border p-3">
              <MacroSplitRing
                dailyKcal={cep}
                proteinG={proteinG}
                carbG={carbG}
                fatG={fatG}
                size="sm"
              />
            </div>
            <SaveButton />
          </div>

          <input type="hidden" name="dailyKcal" value={dailyKcal} />
          <input type="hidden" name="proteinG" value={proteinG} />
          <input type="hidden" name="carbG" value={carbG} />
          <input type="hidden" name="fatG" value={fatG} />
          <input type="hidden" name="pal" value={pal ?? ""} />
          <input type="hidden" name="deficitSurplus" value={deficitSurplus} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DailyTargetsCard({
  assignmentId,
  plan,
  history,
  weightKg,
  ffmKg,
  macroPrefill,
}: {
  assignmentId: string;
  plan: NutritionPlanDetail;
  history: NutritionPlanMacroHistoryRow[];
  weightKg: number | null;
  ffmKg: number | null;
  macroPrefill: MacroCalculatorPrefill | null;
}) {
  // Same card treatment as the client zone's chart cards (ChartCard /
  // InbodyScoreCard, src/components/chart-card.tsx) — rounded-2xl, a plain
  // <h3> label instead of CardHeader/CardTitle, no border/shadow (this is a
  // static summary, not a link/button). MacroSplitRing's own legend (colour
  // dot + name + grams + %) replaces what used to be a separate, visually
  // disconnected grid of plain numbers next to it.
  return (
    <Card elevated>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-medium text-foreground">Denní cíle</h3>
            {plan.subtitle && (
              <p className="text-xs text-muted-foreground">{plan.subtitle}</p>
            )}
          </div>
          <EditDailyTargetsDrawer
            assignmentId={assignmentId}
            plan={plan}
            weightKg={weightKg}
            ffmKg={ffmKg}
            macroPrefill={macroPrefill}
          />
        </div>
        <div className="flex justify-center">
          <MacroSplitRing
            dailyKcal={plan.dailyKcal}
            proteinG={plan.proteinG}
            carbG={plan.carbG}
            fatG={plan.fatG}
          />
        </div>

        {history.length > 0 && (
          <Collapsible>
            <CollapsibleTrigger
              render={
                <Button type="button" variant="ghost" size="sm" className="w-fit" />
              }
            >
              Historie ({history.length})
            </CollapsibleTrigger>
            <CollapsiblePanel>
              <div className="flex flex-col gap-1.5 pt-2">
                {history.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg bg-muted/50 py-2 pr-1 pl-3 text-xs text-muted-foreground"
                  >
                    <span className="text-foreground">
                      {new Date(row.createdAt).toLocaleDateString("cs-CZ")}
                    </span>
                    <span>·</span>
                    <span>{row.dailyKcal} kcal</span>
                    <span>·</span>
                    <span>B {row.proteinG} g</span>
                    <span>·</span>
                    <span>S {row.carbG} g</span>
                    <span>·</span>
                    <span>T {row.fatG} g</span>
                    <div className="ml-auto">
                      <DeleteIconButton
                        label="Smazat záznam z historie"
                        confirmMessage="Smazat tento záznam z historie denních cílů?"
                        onDelete={() =>
                          deleteNutritionPlanMacroHistoryEntry(assignmentId, row.id)
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CollapsiblePanel>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}

export function NutritionPlanEditor({
  assignmentId,
  plan,
  foods,
  recipes,
  macroHistory,
  weightKg,
  ffmKg,
  macroPrefill,
  desiredMealTypes,
}: {
  assignmentId: string;
  plan: NutritionPlanDetail;
  foods: NutritionFood[];
  recipes: NutritionRecipe[];
  macroHistory: NutritionPlanMacroHistoryRow[];
  // Client's latest InBody reading — only feeds the "upravit denní cíle"
  // drawer's macro table (g/kg columns); null there just disables those
  // two columns instead of blocking anything.
  weightKg: number | null;
  ffmKg: number | null;
  // Weight/height/age/sex/FFM for the drawer's CEP calculator; null just
  // starts it blank.
  macroPrefill: MacroCalculatorPrefill | null;
  // From the intake questionnaire — seeds AddMealsWizard's step-1 selection.
  desiredMealTypes: string[];
}) {
  // Per-jídlo macros as currently typed in its (possibly still-open)
  // MealMacroEditor, keyed by meal target id — lets
  // MealMacroReconciliationSummary track edits live, before they're even
  // saved, instead of only after. See MealMacroEditor's onLiveChange.
  const [liveMacros, setLiveMacros] = useState<
    Record<string, { proteinG: number; carbG: number; fatG: number }>
  >({});

  // mealTypes from the most recent AddMealsWizard submit — a target whose
  // mealType is in here gets its MealMacroEditor seeded open (see
  // MealTargetRow/MealMacroEditor's initiallyExpanded) instead of
  // collapsed, since it just came out of the wizard and is worth a look
  // before it's saved on its own. Only matters for a target's *first*
  // mount — an already-existing target reused across this render (stable
  // id, no remount) ignores it and keeps whatever expand state it's in.
  const [lastWizardMealTypes, setLastWizardMealTypes] = useState<Set<string>>(new Set());

  return (
    <div className="flex flex-col gap-6">
      <DailyTargetsCard
        assignmentId={assignmentId}
        plan={plan}
        history={macroHistory}
        weightKg={weightKg}
        ffmKg={ffmKg}
        macroPrefill={macroPrefill}
      />

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">
            Jídla
            {plan.mealTargets.length > 0 && (
              <span className="ml-1.5 font-normal text-muted-foreground">
                · {plan.mealTargets.length}
              </span>
            )}
          </h2>
          <AddMealsWizard
            // Remounts on ANY saved change (add/remove/edit), not just a
            // count change — the wizard seeds its initial state straight
            // from `plan` on mount (see initialSelected/initialDrafts), so
            // without this an edit that doesn't change the meal count would
            // reopen showing stale pre-edit values.
            key={plan.mealTargets
              .map((t) => `${t.id}:${t.pctOfDaily}:${t.proteinG}:${t.carbG}:${t.fatG}`)
              .join(",")}
            assignmentId={assignmentId}
            plan={plan}
            desiredMealTypes={desiredMealTypes}
            onSaved={(mealTypes) => setLastWizardMealTypes(new Set(mealTypes))}
          />
        </div>

        {plan.mealTargets.length > 0 && (
          <>
            <MealAllocationSummary mealTargets={plan.mealTargets} />
            <MealMacroReconciliationSummary
              mealTargets={plan.mealTargets}
              liveMacros={liveMacros}
              plan={plan}
            />
          </>
        )}

        {plan.mealTargets.length > 0 ? (
          <div className="flex flex-col gap-2">
            {plan.mealTargets.map((target) => (
              <MealTargetRow
                key={target.id}
                assignmentId={assignmentId}
                target={target}
                foods={foods}
                recipes={recipes.filter((recipe) => recipe.mealType === target.mealType)}
                dailyKcal={plan.dailyKcal}
                initiallyExpanded={lastWizardMealTypes.has(target.mealType)}
                onLiveMacroChange={(macros) =>
                  setLiveMacros((prev) => ({ ...prev, [target.id]: macros }))
                }
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Zatím žádné jídlo v plánu.</p>
        )}
      </div>
    </div>
  );
}
