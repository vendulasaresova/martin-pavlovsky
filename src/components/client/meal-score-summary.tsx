"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { saveFavoriteCombo } from "@/app/client/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function formatPoints(points: number): string {
  const rounded = Math.round(points * 10) / 10;
  const label = rounded === 1 ? "bod" : rounded >= 2 && rounded <= 4 ? "body" : "bodů";
  return `${rounded.toLocaleString("cs-CZ")} ${label}`;
}

// Sits above MealFoodsAccordion on the meal detail page — the live "how am
// I doing" readout for NutritionPlanHelp's step 2 (sum the selected
// surovinys' skóre against the meal's cílové skóre), plus the entry point
// to save the current selection as an oblíbená kombinace.
export function MealScoreSummary({
  assignmentId,
  mealTargetId,
  mealType,
  requiredScore,
  currentScore,
  selectedCount,
}: {
  assignmentId: string;
  mealTargetId: string;
  mealType: string;
  requiredScore: number;
  currentScore: number;
  selectedCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const met = currentScore >= requiredScore;
  const remaining = Math.max(0, requiredScore - currentScore);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">
          {currentScore}
          <span className="text-base font-normal text-muted-foreground">
            {" "}
            / {requiredScore}
          </span>
        </span>
        {met ? (
          <Badge variant="wine" className="gap-1">
            <CheckCircle2 className="size-3.5" />
            Skóre splněno
          </Badge>
        ) : selectedCount > 0 ? (
          <span className="text-sm text-muted-foreground">
            Ještě {formatPoints(remaining)} do cíle
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">
            Vyber suroviny, ze kterých si jídlo poskládáš
          </span>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={<Button variant="outline" size="xl" disabled={selectedCount === 0} />}
        >
          Uložit jako oblíbenou
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Uložit jako oblíbenou kombinaci</DialogTitle>
          </DialogHeader>
          <form
            action={async (formData) => {
              const name = String(formData.get("name") ?? "");
              const result = await saveFavoriteCombo(
                assignmentId,
                mealTargetId,
                mealType,
                name
              );
              if (result.ok) {
                setOpen(false);
                setError("");
              } else {
                setError(result.error);
              }
            }}
            className="flex flex-col gap-4"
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
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="submit" size="xl">
                Uložit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
