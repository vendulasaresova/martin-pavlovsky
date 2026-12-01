import Link from "next/link";
import { ChefHat, ChevronRight, Heart } from "lucide-react";

import { Badge } from "@/design-system/atoms/badge";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { Card, CardContent } from "@/design-system/molecules/card";
import { MEAL_TYPE_ICON } from "@/lib/nutrition-meal-slugs";
import type { ClientRecipe } from "@/lib/recipe-library";

// One recipe as a row, the same design as the Jídla dne cards on the plan:
// the jídlo's icon, the title with time and energy as a pill, the intro
// under it, the arrow in. Used by the Recepty list and "Podobné recepty".
export function RecipeListItem({
  recipe,
  href,
  mealType,
}: {
  recipe: ClientRecipe & { favorite?: boolean };
  href: string;
  mealType: string;
}) {
  const Icon = MEAL_TYPE_ICON[mealType] ?? ChefHat;
  return (
    <Link href={href} className="group rounded-card outline-none focus-visible:ring-3 focus-visible:ring-ring">
      <Card interactive>
        <CardContent className="flex items-center gap-3">
          <IconChip>
            <Icon className="size-4.5" strokeWidth={1.75} />
          </IconChip>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground">{recipe.title}</span>
              {recipe.clientId && (
                <Badge variant="muted" className="font-normal">
                  Tvůj recept
                </Badge>
              )}
              {recipe.favorite && (
                <Heart aria-label="V oblíbených" className="size-3.5 fill-current text-muted-foreground" />
              )}
              <Badge variant="outline">
                {recipe.minutes} min · {recipe.totalKcal} kcal
              </Badge>
            </span>
            {recipe.intro && <span className="truncate text-xs text-muted-foreground">{recipe.intro}</span>}
          </div>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </CardContent>
      </Card>
    </Link>
  );
}
