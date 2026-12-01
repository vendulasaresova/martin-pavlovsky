"use client";

import { useState } from "react";
import { ChefHat, Heart, Search } from "lucide-react";

import { RecipeListItem } from "@/components/client/recipe-list-item";

import { Button } from "@/design-system/atoms/button";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { FilterBar, FilterDivider, FilterSelect } from "@/design-system/molecules/filter-bar";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";
import { cn } from "@/lib/utils";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/design-system/molecules/input-group";
import { SectionHeader } from "@/design-system/molecules/section-header";
import type { MealRecipes } from "@/lib/db/queries/client-recipes";
import type { ClientRecipe } from "@/lib/recipe-library";

const ALL = "vse";

const TIME_OPTIONS = [
  { value: ALL, label: "Jakýkoli" },
  { value: "10", label: "Do 10 min" },
  { value: "20", label: "Do 20 min" },
  { value: "30", label: "Do 30 min" },
];

const KIND_OPTIONS = [
  { value: ALL, label: "Vše" },
  { value: "maso", label: "S masem" },
  { value: "ryba", label: "S rybou" },
  { value: "bez", label: "Bez masa a ryb" },
];

// "kuřecí" finds "Kuřecí" and "kureci": lower case, no diacritics.
const normalize = (text: string) =>
  text.toLocaleLowerCase("cs").normalize("NFD").replace(/\p{Diacritic}/gu, "");

function kindOf(recipe: ClientRecipe) {
  const groups = recipe.items.filter((item) => item.slot === "Bílkoviny").map((item) => item.foodGroup);
  if (groups.includes("Maso")) return "maso";
  if (groups.includes("Ryby")) return "ryba";
  return "bez";
}

// Recepty with a large library in mind: search by name or ingredient, and
// the same quiet filter pills as the rest of the app (jídlo, čas, druh).
// All jídla: a section each; one jídlo: just its grid.
export function RecipeBrowser({ assignmentId, meals }: { assignmentId: string; meals: MealRecipes[] }) {
  const [query, setQuery] = useState("");
  const [meal, setMeal] = useState(ALL);
  const [time, setTime] = useState(ALL);
  const [kind, setKind] = useState(ALL);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const needle = normalize(query.trim());
  const matches = (recipe: ClientRecipe & { favorite: boolean }) =>
    (!onlyFavorites || recipe.favorite) &&
    (!needle ||
      normalize(recipe.title).includes(needle) ||
      recipe.items.some((item) => normalize(item.name).includes(needle))) &&
    (time === ALL || recipe.minutes <= Number(time)) &&
    (kind === ALL || kindOf(recipe) === kind);

  const sections = meals
    .filter((m) => meal === ALL || m.slug === meal)
    .map((m) => ({ ...m, recipes: m.recipes.filter(matches) }))
    .filter((m) => m.recipes.length > 0);
  const count = sections.reduce((sum, m) => sum + m.recipes.length, 0);
  const filtered = needle !== "" || meal !== ALL || time !== ALL || kind !== ALL || onlyFavorites;

  function reset() {
    setQuery("");
    setMeal(ALL);
    setTime(ALL);
    setKind(ALL);
    setOnlyFavorites(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label="Hledat recept"
            placeholder="Hledej recept nebo surovinu"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">
            {count} {count === 1 ? "recept" : count >= 2 && count <= 4 ? "recepty" : "receptů"}
          </span>
          <FilterBar aria-label="Filtr receptů">
            <ToggleGroup
              type="multiple"
              variant="filter"
              aria-label="Jen oblíbené recepty"
              value={onlyFavorites ? ["oblibene"] : []}
              onValueChange={(values) => setOnlyFavorites(values.includes("oblibene"))}
            >
              <ToggleGroupItem value="oblibene">
                <Heart className={cn(onlyFavorites && "fill-current")} />
                Oblíbené
              </ToggleGroupItem>
            </ToggleGroup>
            <FilterDivider />
            <FilterSelect
              label="Jídlo"
              allValue={ALL}
              value={meal}
              onValueChange={setMeal}
              options={[{ value: ALL, label: "Všechna" }, ...meals.map((m) => ({ value: m.slug, label: m.mealType }))]}
            />
            <FilterSelect label="Čas" allValue={ALL} value={time} onValueChange={setTime} options={TIME_OPTIONS} />
            <FilterSelect label="Druh" allValue={ALL} value={kind} onValueChange={setKind} options={KIND_OPTIONS} />
          </FilterBar>
        </div>
      </div>

      {count === 0 ? (
        <EmptyState variant="card" icon={<ChefHat strokeWidth={1.5} />} title="Nic takového tu není">
          {filtered && (
            <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={reset}>
              Zrušit filtry
            </Button>
          )}
        </EmptyState>
      ) : (
        sections.map((m) => {
          return (
            <section key={m.mealType} className="flex flex-col gap-3">
              {meal === ALL && <SectionHeader title={m.mealType} />}
              {/* Stacked rows like Jídla dne on the plan: what it is with
                  time and energy as a pill, the intro under it, the arrow in. */}
              <div className="flex flex-col gap-2">
                {m.recipes.map((recipe) => (
                  <RecipeListItem
                    key={recipe.id}
                    recipe={recipe}
                    mealType={m.mealType}
                    href={`/client/plan/${assignmentId}/recepty/${recipe.id}?jidlo=${m.slug}`}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
