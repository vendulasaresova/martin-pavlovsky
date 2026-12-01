"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";

import { saveMyRecipe } from "@/app/client/actions";
import { RecipeStepsField } from "@/components/client/recipe-steps-field";
import {
  getFoodItemTier,
  sortFoodItemsForClient,
  type FoodItem,
} from "@/components/client/meal-foods-table";
import { Badge } from "@/design-system/atoms/badge";
import { Button } from "@/design-system/atoms/button";
import { Input } from "@/design-system/atoms/input";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Alert } from "@/design-system/molecules/alert";
import { Field } from "@/design-system/molecules/field";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { Stat } from "@/design-system/molecules/stat";
import { Stepper } from "@/design-system/molecules/stepper";
import { FilterBar, FilterSelect } from "@/design-system/molecules/filter-bar";
import { SectionHeader } from "@/design-system/molecules/section-header";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";
import { toast } from "@/design-system/organisms/toast";
import type { NutritionFood } from "@/lib/db/queries/nutrition";
import { enumerateCombos, formatHouseholdPortionNote } from "@/lib/nutrition-autofill";
import { foodGroupLabel } from "@/lib/nutrition-food-groups";
import { MACRO_ICON } from "@/lib/nutrition-macro-icons";

type Macro = "Bílkoviny" | "Sacharidy" | "Tuky";
type Picks = Partial<Record<Macro, FoodItem>>;

const MACRO_STEP: Record<Macro, { label: string; prompt: string }> = {
  Bílkoviny: { label: "Bílkovina", prompt: "Vyber bílkovinu" },
  Sacharidy: { label: "Sacharid", prompt: "Vyber sacharid" },
  Tuky: { label: "Tuk", prompt: "Doplň tuk" },
};
const ALL = "vse";

const shortName = (name: string) => name.replace(/\s*\(.*\)$/, "");

// "Přidat vlastní recept": a panel over the meal page (the tables stay as
// they are) where the client puts a jídlo together step by step without
// counting skóre, then names it, adds what goes in to taste and the steps,
// and saves it among their Recepty (saveMyRecipe) as "Tvůj recept".
// Bílkovina, then sacharid; the tuk step offers only tuky worth exactly the
// points still missing (enumerateCombos, the same rule as the tables), or
// is left out when nothing's missing. Doplňky ("D") stay out, they're taken
// only in part.
export function MealBuilderSheet({
  assignmentId,
  mealType,
  requiredScore,
  mealKcal,
  items,
  foods,
}: {
  assignmentId: string;
  mealType: string;
  requiredScore: number;
  mealKcal: number;
  items: FoodItem[];
  foods: NutritionFood[];
}) {
  const foodsById = new Map(foods.map((food) => [food.id, food]));
  const validCombos = enumerateCombos(requiredScore);
  const [picks, setPicks] = useState<Picks>({});
  const [filter, setFilter] = useState(ALL);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const tierOf = (item: FoodItem) => {
    const tier = getFoodItemTier(item, foodsById);
    return typeof tier === "number" ? tier : null;
  };
  const groupOf = (item: FoodItem) => foodsById.get(item.foodId)?.foodGroup ?? null;
  const portionOf = (item: FoodItem) => {
    const food = foodsById.get(item.foodId);
    return (
      item.clientPortionNote ??
      formatHouseholdPortionNote(item.grams, food?.householdUnitLabel ?? null, food?.householdUnitGrams ?? null)
    );
  };
  const describe = (item: FoodItem) =>
    [portionOf(item), `${item.grams} g`, `${item.energyKcal} kcal`].filter(Boolean).join(" · ");

  const bTier = picks.Bílkoviny ? tierOf(picks.Bílkoviny) : null;
  const sTier = picks.Sacharidy ? tierOf(picks.Sacharidy) : null;
  // Tuk points still missing once bílkovina and sacharid are chosen (null = none).
  const neededTuky =
    bTier != null && sTier != null
      ? (validCombos.find((c) => c.bilkTier === bTier && c.sachTier === sTier)?.tukyScore ?? null)
      : null;
  const tukyStep = !picks.Sacharidy || neededTuky != null || !!picks.Tuky;

  const macros: Macro[] = tukyStep ? ["Bílkoviny", "Sacharidy", "Tuky"] : ["Bílkoviny", "Sacharidy"];
  const current: Macro | null = macros.find((macro) => !picks[macro]) ?? null;
  const steps = [
    ...macros.map((macro) => {
      const Icon = MACRO_ICON[macro];
      return { label: MACRO_STEP[macro].label, icon: <Icon /> };
    }),
    { label: "Hotovo", icon: <Check /> },
  ];
  const currentIndex = current ? macros.indexOf(current) : macros.length;

  function fits(macro: Macro, tier: number) {
    if (macro === "Bílkoviny") return validCombos.some((c) => c.bilkTier === tier);
    if (macro === "Sacharidy") return validCombos.some((c) => c.bilkTier === bTier && c.sachTier === tier);
    return tier === neededTuky;
  }

  const pool = current
    ? items.filter((item) => item.macro === current && tierOf(item) != null)
    : [];
  const candidates = sortFoodItemsForClient(
    pool.filter((item) => fits(current!, tierOf(item)!)),
    tierOf,
    groupOf
  );
  const groups = [...new Set(candidates.map((item) => foodGroupLabel(groupOf(item))))];
  const shown = filter === ALL ? candidates : candidates.filter((item) => foodGroupLabel(groupOf(item)) === filter);

  const chosen = macros.map((macro) => picks[macro]).filter((item): item is FoodItem => !!item);
  const totalKcal = chosen.reduce((sum, item) => sum + item.energyKcal, 0);

  // Going back to a step clears it and everything after it: what fits
  // later depends on it.
  function goTo(index: number) {
    const keep = macros.slice(0, index);
    setPicks((prev) => Object.fromEntries(keep.map((macro) => [macro, prev[macro]])) as Picks);
    setFilter(ALL);
    setError(null);
  }

  function pick(macro: Macro, item: FoodItem) {
    setPicks((prev) => ({ ...prev, [macro]: item }));
    setFilter(ALL);
  }


  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) goTo(0);
      }}
    >
      <SheetTrigger render={<Button />}>
        <Plus />
        Přidat vlastní recept
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Vlastní recept · {mealType}</SheetTitle>
        </SheetHeader>

        {current ? (
          <>
            <SheetBody className="flex flex-col gap-4">
              <Stepper steps={steps} current={currentIndex} onStepClick={goTo} />

              <SectionHeader
                as="h3"
                title={MACRO_STEP[current].prompt}
                action={
                  groups.length > 1 && (
                    <FilterBar aria-label="Filtr surovin">
                      <FilterSelect
                        label="Druh"
                        allValue={ALL}
                        value={filter}
                        onValueChange={setFilter}
                        options={[
                          { value: ALL, label: "Vše" },
                          ...groups.map((group) => ({ value: group, label: group })),
                        ]}
                      />
                    </FilterBar>
                  )
                }
              />
              <ItemList variant="divided">
                {shown.map((item) => (
                  <ListItem
                    key={item.id}
                    title={shortName(item.name)}
                    description={describe(item)}
                    trailing={<Badge variant="outline">skóre {tierOf(item)}</Badge>}
                    onActivate={() => pick(current, item)}
                  />
                ))}
              </ItemList>
            </SheetBody>
            {currentIndex > 0 && (
              <SheetFooter>
                <Button type="button" variant="outline" onClick={() => goTo(currentIndex - 1)}>
                  Zpět
                </Button>
              </SheetFooter>
            )}
          </>
        ) : (
          <SheetForm
            action={async (formData) => {
              setError(null);
              const result = await saveMyRecipe(
                assignmentId,
                mealType,
                chosen.map((item) => item.id),
                formData
              );
              if (!result.ok) {
                setError(result.error);
                return;
              }
              toast.success("Recept je uložený. Najdeš ho v Receptech.");
              setOpen(false);
              goTo(0);
            }}
          >
            <SheetBody className="flex flex-col gap-4">
              <Stepper steps={steps} current={currentIndex} onStepClick={goTo} />
              <ItemList variant="divided">
                {chosen.map((item) => (
                  <ListItem
                    key={item.id}
                    title={shortName(item.name)}
                    meta={
                      <Badge variant="muted" className="font-normal">
                        {MACRO_STEP[item.macro as Macro].label}
                      </Badge>
                    }
                    description={describe(item)}
                  />
                ))}
              </ItemList>
              <Stat value={`${totalKcal} kcal`} label={`celkem · cíl jídla ${mealKcal} kcal`} />
              {error && <Alert>{error}</Alert>}
              <Field label="Název receptu" htmlFor="recipe-title">
                <Input
                  id="recipe-title"
                  name="title"
                  defaultValue={chosen.map((item) => shortName(item.name)).join(", ")}
                  maxLength={80}
                  required
                />
              </Field>
              <Field label="Čas přípravy (min)" htmlFor="recipe-minutes">
                <Input id="recipe-minutes" name="minutes" type="number" inputMode="numeric" min={1} max={600} defaultValue={15} />
              </Field>
              <Field label="Další suroviny" htmlFor="recipe-extras">
                <Input id="recipe-extras" name="extras" placeholder="Třeba rajče, cibule, bazalka" maxLength={300} />
              </Field>
              <Alert variant="info">
                Navíc můžeš bez počítání: zeleninu, koření a bylinky, vodu, čaj nebo kávu bez cukru a mléka a trochu
                hořčice, kečupu nebo sójové omáčky.
              </Alert>
              <RecipeStepsField />
            </SheetBody>
            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => goTo(0)}>
                Začít znovu
              </Button>
              <SubmitButton loadingText="Ukládám…">Uložit recept</SubmitButton>
            </SheetFooter>
          </SheetForm>
        )}
      </SheetContent>
    </Sheet>
  );
}
