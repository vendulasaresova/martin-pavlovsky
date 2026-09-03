"use client";

import { useRef, useState, useTransition } from "react";
import { Wand2 } from "lucide-react";

import {
  addNutritionFoodItem,
  addNutritionMealTarget,
  autoFillMealTargetMacro,
  createNutritionFood,
  deleteNutritionFoodItem,
  deleteNutritionMealTarget,
  updateNutritionFoodItem,
  updateNutritionPlanMacros,
} from "@/app/admin/clients/[id]/nutrition-plan/[assignmentId]/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { FormSelect } from "@/components/admin/form-select";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  NutritionFood,
  NutritionPlanDetail,
  NutritionPlanFoodItemDetail,
} from "@/lib/db/queries/nutrition";
import { MEAL_ORDER, MEAL_TYPE_ICON } from "@/lib/nutrition-meal-slugs";

const MEAL_TYPE_OPTIONS = MEAL_ORDER.map((mealType) => ({
  value: mealType,
  label: mealType,
}));

const MACRO_ORDER = ["Bílkoviny", "Sacharidy", "Tuky"];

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
      <span className="truncate text-sm" title={item.foodName}>
        {item.foodName}
      </span>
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

// Bulk-computes grams/kcal for every food in this macro section from the
// plan's macro target + each food's own per-100g density (see
// nutrition-autofill.ts) — an alternative to filling in ~20-30 rows by
// hand. Only meaningful once the meal has a cílové skóre (it defines the
// "1 exchange unit" the portions are scaled against), so it's hidden
// otherwise rather than silently no-op-ing.
function AutoFillButton({
  assignmentId,
  mealTargetId,
  macro,
}: {
  assignmentId: string;
  mealTargetId: string;
  macro: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(() =>
          autoFillMealTargetMacro(assignmentId, mealTargetId, macro)
        )
      }
    >
      <Wand2 className="size-3.5" />
      {pending ? "Počítám…" : "Dopočítat gramáž"}
    </Button>
  );
}

function MacroSection({
  assignmentId,
  mealTargetId,
  requiredScore,
  macro,
  items,
}: {
  assignmentId: string;
  mealTargetId: string;
  requiredScore: number | null;
  macro: string;
  items: NutritionPlanFoodItemDetail[];
}) {
  const filledCount = items.filter((item) => item.grams > 0).length;

  return (
    <AccordionItem value={macro}>
      <AccordionTrigger>
        <span className="flex-1 text-left">{macro}</span>
        <span className="text-xs font-normal text-muted-foreground">
          {filledCount}/{items.length} vyplněno
        </span>
      </AccordionTrigger>
      <AccordionPanel>
        <div className="flex flex-col gap-2">
          {requiredScore !== null && items.length > 0 && (
            <div>
              <AutoFillButton
                assignmentId={assignmentId}
                mealTargetId={mealTargetId}
                macro={macro}
              />
            </div>
          )}
          {items.length > 0 ? (
            <div className="overflow-hidden rounded-lg border border-border">
              <div className={`${ROW_GRID} items-center border-b border-border bg-muted/50 px-1 py-1.5 text-xs text-muted-foreground`}>
                <span>Potravina</span>
                <span>Skóre</span>
                <span>Porce</span>
                <span>Gramáž</span>
                <span>Energie</span>
                <span />
              </div>
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <FoodItemRow key={item.id} assignmentId={assignmentId} item={item} />
                ))}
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
  requiredScore,
  foods,
  foodItems,
}: {
  assignmentId: string;
  mealTargetId: string;
  requiredScore: number | null;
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

  return (
    <div className="flex flex-col gap-3">
      <Accordion multiple defaultValue={MACRO_ORDER}>
        {MACRO_ORDER.map((macro) => (
          <MacroSection
            key={macro}
            assignmentId={assignmentId}
            mealTargetId={mealTargetId}
            requiredScore={requiredScore}
            macro={macro}
            items={byMacro.get(macro) ?? []}
          />
        ))}
      </Accordion>

      {missingFoods.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            + Přidat potravinu zpět z katalogu ({missingFoods.length})
          </summary>
          <form
            key={foodItems.length}
            action={addNutritionFoodItem.bind(null, assignmentId, mealTargetId)}
            className="mt-2 flex items-end gap-2"
          >
            <div className="min-w-48 flex-1">
              <FoodCombobox foods={missingFoods} />
            </div>
            <Button type="submit" size="sm" variant="outline">
              + Přidat
            </Button>
          </form>
        </details>
      )}

      <NewFoodForm assignmentId={assignmentId} mealTargetId={mealTargetId} />
    </div>
  );
}

function MealTargetCard({
  assignmentId,
  target,
  foods,
}: {
  assignmentId: string;
  target: NutritionPlanDetail["mealTargets"][number];
  foods: NutritionFood[];
}) {
  const Icon = MEAL_TYPE_ICON[target.mealType];

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <div className="flex items-center gap-2">
          {Icon && <Icon className="size-4.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />}
          <CardTitle className="flex-1">{target.mealType}</CardTitle>
          <Badge variant="outline">{target.pctOfDaily}% CEP</Badge>
          {target.requiredScore !== null && (
            <Badge variant="wine">skóre {target.requiredScore}</Badge>
          )}
          <DeleteIconButton
            label="Smazat jídlo"
            confirmMessage="Smazat toto jídlo i všechny jeho potraviny?"
            onDelete={() =>
              deleteNutritionMealTarget(assignmentId, target.id)
            }
          />
        </div>
      </CardHeader>
      <CardContent>
        <FoodItemsSection
          assignmentId={assignmentId}
          mealTargetId={target.id}
          requiredScore={target.requiredScore}
          foods={foods}
          foodItems={target.foodItems}
        />
      </CardContent>
    </Card>
  );
}

function AddMealTargetForm({ assignmentId }: { assignmentId: string }) {
  return (
    <form
      action={addNutritionMealTarget.bind(null, assignmentId)}
      className="flex flex-wrap items-end gap-2"
    >
      <div className="flex w-40 flex-col gap-1">
        <Label className="text-xs">Jídlo</Label>
        <FormSelect
          name="mealType"
          placeholder="Vyber"
          options={MEAL_TYPE_OPTIONS}
        />
      </div>
      <div className="flex w-28 flex-col gap-1">
        <Label className="text-xs">% z CEP</Label>
        <InputGroup>
          <InputGroupInput name="pctOfDaily" type="number" min="0" max="100" required />
          <InputGroupAddon align="inline-end">
            <InputGroupText>%</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </div>
      <div className="flex w-28 flex-col gap-1">
        <Label className="text-xs">Cílové skóre</Label>
        <Input name="requiredScore" type="number" min="0" />
      </div>
      <Button type="submit" variant="outline">
        + Přidat jídlo
      </Button>
    </form>
  );
}

export function NutritionPlanEditor({
  assignmentId,
  plan,
  foods,
}: {
  assignmentId: string;
  plan: NutritionPlanDetail;
  foods: NutritionFood[];
}) {
  return (
    <div className="flex flex-col gap-6">
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Denní cíle</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
          <div className="shrink-0 rounded-lg border border-dashed border-border p-3 lg:order-2">
            <MacroSplitRing
              dailyKcal={plan.dailyKcal}
              proteinG={plan.proteinG}
              carbG={plan.carbG}
              fatG={plan.fatG}
              size="sm"
            />
          </div>
          <form
            action={updateNutritionPlanMacros.bind(null, assignmentId)}
            className="flex flex-1 flex-col gap-4 lg:order-1"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="title">Název</Label>
                <Input id="title" name="title" defaultValue={plan.title} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="subtitle">Podtitulek</Label>
                <Input
                  id="subtitle"
                  name="subtitle"
                  defaultValue={plan.subtitle ?? ""}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="dailyKcal">Denní příjem</Label>
                <InputGroup>
                  <InputGroupInput
                    id="dailyKcal"
                    name="dailyKcal"
                    type="number"
                    min="0"
                    defaultValue={plan.dailyKcal}
                    required
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>kcal</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="proteinG">Bílkoviny</Label>
                <InputGroup>
                  <InputGroupInput
                    id="proteinG"
                    name="proteinG"
                    type="number"
                    min="0"
                    defaultValue={plan.proteinG}
                    required
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>g</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="carbG">Sacharidy</Label>
                <InputGroup>
                  <InputGroupInput
                    id="carbG"
                    name="carbG"
                    type="number"
                    min="0"
                    defaultValue={plan.carbG}
                    required
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>g</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="fatG">Tuky</Label>
                <InputGroup>
                  <InputGroupInput
                    id="fatG"
                    name="fatG"
                    type="number"
                    min="0"
                    defaultValue={plan.fatG}
                    required
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>g</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </div>
            </div>
            <div>
              <SaveButton />
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {plan.mealTargets.map((target) => (
          <MealTargetCard
            key={target.id}
            assignmentId={assignmentId}
            target={target}
            foods={foods}
          />
        ))}

        <AddMealTargetForm
          key={plan.mealTargets.length}
          assignmentId={assignmentId}
        />
      </div>
    </div>
  );
}
