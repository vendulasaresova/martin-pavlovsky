"use client";

import { useState, type ReactNode } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";

import { saveFavoriteCombo } from "@/app/client/actions";
import { MACRO_ICON } from "@/lib/nutrition-macro-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useMediaQuery } from "@/hooks/use-media-query";

function formatPoints(points: number): string {
  const rounded = Math.round(points * 10) / 10;
  const label = rounded === 1 ? "bod" : rounded >= 2 && rounded <= 4 ? "body" : "bodů";
  return `${rounded.toLocaleString("cs-CZ")} ${label}`;
}

const MACRO_ORDER = ["Bílkoviny", "Sacharidy", "Tuky"];

// Sits above MealFoodsAccordion on the meal detail page — the live "how am
// I doing" readout for NutritionPlanHelp's step 1-2 (vybírej v pořadí
// bílkoviny → sacharidy → tuky, sum the selected surovinys' skóre against
// the meal's cílové skóre), plus the entry point to save the current
// selection as an oblíbená kombinace.
//
// "Splněno" requires both the point total AND at least 2 of the 3 macro
// tables to be represented — four tier-1 Sacharidy picks numerically sum to
// the target too, but that's not what a balanced meal from this plan looks
// like, so it gets its own in-between state (same destructive/10 + destructive
// recipe FoodRow's D-tier warning uses, not a new color) instead of silently
// passing.
export function MealScoreSummary({
  assignmentId,
  mealTargetId,
  mealType,
  requiredScore,
  scoreByMacro,
  selectedCount,
}: {
  assignmentId: string;
  mealTargetId: string;
  mealType: string;
  requiredScore: number;
  scoreByMacro: Record<string, number>;
  selectedCount: number;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const currentScore = Object.values(scoreByMacro).reduce((sum, v) => sum + v, 0);
  const macrosRepresented = Object.values(scoreByMacro).filter((v) => v > 0).length;
  const numericallyMet = currentScore >= requiredScore;
  const met = numericallyMet && macrosRepresented >= 2;
  const remaining = Math.max(0, requiredScore - currentScore);

  let status: ReactNode;
  if (met) {
    status = (
      <Badge variant="wine" className="gap-1">
        <CheckCircle2 className="size-3.5" />
        Skóre splněno
      </Badge>
    );
  } else if (numericallyMet) {
    status = (
      <span className="flex items-center gap-1.5 text-sm text-destructive">
        <TriangleAlert className="size-3.5 shrink-0" />
        Zatím jen z jedné kategorie — přidej i další
      </span>
    );
  } else if (selectedCount > 0) {
    status = (
      <span className="text-sm text-muted-foreground">
        Ještě {formatPoints(remaining)} do cíle
      </span>
    );
  } else {
    status = (
      <span className="text-sm text-muted-foreground">
        Vyber suroviny, ze kterých si jídlo poskládáš
      </span>
    );
  }

  return (
    // elevated, no explicit ring — same "separation via bg-card contrast
    // only, no border" shape every other Card in the client zone uses.
    <Card elevated>
      <CardContent className="grid gap-6 sm:grid-cols-2 sm:items-center">
        {/* Left: the live number — score, status, progress. */}
        <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <span className="text-3xl font-semibold tabular-nums tracking-tight">
            {currentScore}
            <span className="text-base font-normal text-muted-foreground">
              {" "}
              / {requiredScore}
            </span>
          </span>
          {status}
          {/* Fills as the score climbs (Progress's own width transition) —
              turns the same wine accent as the "Skóre splněno" badge once
              met, the one place here wine means "confirmed," same as
              everywhere else it's used. */}
          <Progress
            value={currentScore}
            max={requiredScore}
            className="w-full"
            indicatorClassName={met ? "bg-wine" : undefined}
          />
        </div>

        {/* Right: per-macro breakdown + the save action. */}
        <div className="flex flex-col items-center gap-3 sm:items-end">
          {selectedCount > 0 && (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              {MACRO_ORDER.map((macro) => {
                const Icon = MACRO_ICON[macro];
                return (
                  <span key={macro} className="flex items-center gap-1" title={macro}>
                    <Icon className="size-3.5 shrink-0" strokeWidth={1.5} />
                    <span className="tabular-nums">{scoreByMacro[macro] ?? 0}</span>
                  </span>
                );
              })}
            </div>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={<Button variant="outline" size="xl" disabled={selectedCount === 0} />}
            >
              Uložit jako oblíbenou
            </SheetTrigger>
            <SheetContent side={isDesktop ? "right" : "bottom"}>
              <SheetHeader>
                <SheetTitle>Uložit jako oblíbenou kombinaci</SheetTitle>
              </SheetHeader>
              <form
                action={async (formData) => {
                  const name = String(formData.get("name") ?? "");
                  const note = String(formData.get("note") ?? "");
                  const result = await saveFavoriteCombo(
                    assignmentId,
                    mealTargetId,
                    mealType,
                    name,
                    note
                  );
                  if (result.ok) {
                    setOpen(false);
                    setError("");
                  } else {
                    setError(result.error);
                  }
                }}
                className="flex flex-1 flex-col gap-4 overflow-y-auto p-4"
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="favorite-name">Název</Label>
                  <Input
                    id="favorite-name"
                    name="name"
                    placeholder="Např. Moje ranní mísa"
                    required
                    autoFocus
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="favorite-note">Poznámka / recept (nepovinné)</Label>
                  <Textarea
                    id="favorite-note"
                    name="note"
                    placeholder="Jak si to připravuješ, na co nezapomenout…"
                    className="min-h-24 resize-none"
                  />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <SheetFooter className="mt-auto p-0">
                  <Button type="submit" size="xl">
                    Uložit
                  </Button>
                </SheetFooter>
              </form>
            </SheetContent>
          </Sheet>
        </div>
      </CardContent>
    </Card>
  );
}
