"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Heart, Info, Pencil, Plus, Trash2 } from "lucide-react";

import { useRouter } from "next/navigation";

import { deleteMyRecipe, setMyRecipeFavorite, updateMyRecipe } from "@/app/client/actions";
import { RecipeStepsField } from "@/components/client/recipe-steps-field";
import { Input } from "@/design-system/atoms/input";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Field } from "@/design-system/molecules/field";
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
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { IconButton } from "@/design-system/atoms/icon-button";
import { toast } from "@/design-system/organisms/toast";
import { cn } from "@/lib/utils";

import { IconChip } from "@/design-system/atoms/icon-chip";
import { Badge } from "@/design-system/atoms/badge";
import { Alert } from "@/design-system/molecules/alert";
import { Card, CardContent } from "@/design-system/molecules/card";
import { SectionHeader } from "@/design-system/molecules/section-header";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/design-system/molecules/tooltip";
import { MACRO_ICON } from "@/lib/nutrition-macro-icons";
import type { ClientRecipe } from "@/lib/recipe-library";

// One recipe the way recipe sites show it: one card, the photo on top (when
// there is one), title and a line of intro, time · energy, then the
// ingredients (amount first) beside the numbered steps; stacked on a phone.
export function RecipeView({
  recipe,
  assignmentId,
}: {
  recipe: ClientRecipe & { favorite: boolean };
  assignmentId: string;
}) {
  const router = useRouter();
  const own = recipe.clientId !== null;
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  // The heart: saved right away, shown at once, put back if saving fails.
  const [favorite, setFavorite] = useState(recipe.favorite);
  const [isPending, startTransition] = useTransition();
  function toggleFavorite() {
    const next = !favorite;
    setFavorite(next);
    startTransition(async () => {
      const result = await setMyRecipeFavorite(recipe.id, next);
      if (!result.ok) {
        setFavorite(!next);
        toast.error(result.error);
      } else {
        toast.success(next ? "Uloženo do oblíbených." : "Odebráno z oblíbených.");
      }
    });
  }

  const extras = (recipe.extras ?? "")
    .split(",")
    .map((extra) => extra.trim())
    .filter(Boolean);

  return (
    <Card className="gap-0 py-0">
      {recipe.image && (
        <div className="relative aspect-[16/9] w-full">
          <Image
            src={recipe.image}
            alt={recipe.title}
            fill
            sizes="(min-width: 1280px) 1280px, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <CardContent className="flex flex-col gap-8 py-6 sm:px-8 sm:py-8">
        {/* Title (with the heart) and intro on the left; time · energy (the
            same outline pill as in the list) and, for the client's own
            recipe, edit and delete top right; under the title on a phone. */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="flex flex-col gap-3">
            {/* The heart right by the title. */}
            <div className="flex items-start gap-1">
              <h1 className="text-h1">{recipe.title}</h1>
              <IconButton
                aria-label={favorite ? "Odebrat z oblíbených" : "Uložit do oblíbených"}
                aria-pressed={favorite}
                disabled={isPending}
                onClick={toggleFavorite}
                className="shrink-0"
              >
                <Heart className={cn(favorite && "fill-current")} />
              </IconButton>
            </div>
            {recipe.intro && (
              <p className="text-muted-foreground">{recipe.intro}</p>
            )}
          </div>
          {/* Same 32 px row height as the title's first line, so the pill
              and the buttons sit on its middle. */}
          <div className="flex min-h-8 shrink-0 flex-wrap items-center gap-2">
            <Badge variant="outline">
              {recipe.minutes} min · {recipe.totalKcal} kcal
            </Badge>
            {own && (
              <Badge variant="muted" className="font-normal">
                Tvůj recept
              </Badge>
            )}
            {own && (
              <Sheet open={editing} onOpenChange={setEditing}>
                <SheetTrigger render={<IconButton aria-label="Upravit recept" />}>
                  <Pencil />
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Upravit recept</SheetTitle>
                  </SheetHeader>
                  <SheetForm
                    action={async (formData) => {
                      setEditError(null);
                      const result = await updateMyRecipe(assignmentId, recipe.id, formData);
                      if (!result.ok) {
                        setEditError(result.error);
                        return;
                      }
                      toast.success("Recept je uložený.");
                      setEditing(false);
                      router.refresh();
                    }}
                  >
                    <SheetBody className="flex flex-col gap-4">
                      <Alert variant="info">
                        Suroviny z plánu se tu měnit nedají, gramy se podle nich počítají. Pro jinou kombinaci si přidej
                        nový recept.
                      </Alert>
                      {editError && <Alert>{editError}</Alert>}
                      <Field label="Název receptu" htmlFor="edit-recipe-title">
                        <Input id="edit-recipe-title" name="title" defaultValue={recipe.title} maxLength={80} required />
                      </Field>
                      <Field label="Čas přípravy (min)" htmlFor="edit-recipe-minutes">
                        <Input
                          id="edit-recipe-minutes"
                          name="minutes"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={600}
                          defaultValue={recipe.minutes}
                        />
                      </Field>
                      <Field label="Další suroviny" htmlFor="edit-recipe-extras">
                        <Input
                          id="edit-recipe-extras"
                          name="extras"
                          defaultValue={recipe.extras ?? ""}
                          placeholder="Třeba rajče, cibule, bazalka"
                          maxLength={300}
                        />
                      </Field>
                      <RecipeStepsField initial={recipe.steps} />
                    </SheetBody>
                    <SheetFooter>
                      <SubmitButton>Uložit</SubmitButton>
                    </SheetFooter>
                  </SheetForm>
                </SheetContent>
              </Sheet>
            )}
            {own && (
              <ConfirmDialog
                trigger={<IconButton aria-label="Smazat recept" />}
                title="Smazat tenhle recept?"
                description={recipe.title}
                confirmLabel="Smazat"
                cancelLabel="Nechat"
                onConfirm={async () => {
                  const result = await deleteMyRecipe(assignmentId, recipe.id);
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Recept je smazaný.");
                  router.push(`/client/plan/${assignmentId}/recepty`);
                }}
              >
                <Trash2 />
              </ConfirmDialog>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-[2fr_3fr] md:gap-10">
          <section className="flex flex-col gap-4">
            <SectionHeader
              as="h2"
              title={
                <span className="inline-flex items-center gap-2">
                  Suroviny
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span
                          tabIndex={0}
                          className="flex rounded-full text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
                        />
                      }
                      aria-label="Množství platí pro syrové suroviny, před vařením."
                    >
                      <Info className="size-4" strokeWidth={1.75} />
                    </TooltipTrigger>
                    <TooltipContent>Množství platí pro syrové suroviny, před vařením.</TooltipContent>
                  </Tooltip>
                </span>
              }
            />
            <ul className="flex flex-col gap-3 text-sm">
              {recipe.items.map((item) => {
                // Same makroživina icon as the plan's tables, smaller.
                const MacroIcon = MACRO_ICON[item.slot];
                return (
                  <li key={`${item.slot}-${item.foodId}`} className="flex items-center gap-3">
                    <IconChip size="xs">
                      <MacroIcon strokeWidth={1.5} />
                    </IconChip>
                    <span>
                      <span className="font-medium tabular-nums">
                        {item.grams} g
                      </span>{" "}
                      {item.name}
                      {item.portion && (
                        <span className="text-muted-foreground">
                          {" "}
                          · {item.portion}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
              {/* What goes in to taste, all on one line: free, outside the
                  makroživiny. The plus sits in the icon column above, no chip. */}
              {extras.length > 0 && (
                <li className="flex items-center gap-3">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span
                          tabIndex={0}
                          className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
                        />
                      }
                      aria-label="Nepočítá se do makroživin"
                    >
                      <Plus className="size-4" strokeWidth={1.75} />
                    </TooltipTrigger>
                    <TooltipContent>Nepočítá se do makroživin, přidej podle chuti.</TooltipContent>
                  </Tooltip>
                  <span>
                    {extras.join(", ")}
                    <span className="text-muted-foreground"> · podle chuti</span>
                  </span>
                </li>
              )}
            </ul>
          </section>

          <section className="flex flex-col gap-4">
            <SectionHeader as="h2" title="Postup" />
            {/* A timeline: black numbered dots joined by a line, the same
                24 px column and spacing as Suroviny. */}
            <ol className="flex flex-col text-sm">
              {recipe.steps.map((step, index) => (
                <li key={step} className="relative flex gap-3 pb-3 last:pb-0">
                  {index < recipe.steps.length - 1 && (
                    <span
                      aria-hidden
                      className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-border"
                    />
                  )}
                  <IconChip size="xs" tone="strong">
                    <span className="text-xs font-medium">{index + 1}</span>
                  </IconChip>
                  <p className="pt-0.5">{step}</p>
                </li>
              ))}
            </ol>
            {recipe.tip && (
              <Alert variant="info" title="Tip">
                {recipe.tip}
              </Alert>
            )}
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
