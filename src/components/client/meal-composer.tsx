"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type FoodItem = {
  id: string;
  macro: string;
  name: string;
  score: number | null;
  portionNote: string | null;
  grams: number;
  energyKcal: number;
};

const STEP_ORDER = ["Bílkoviny", "Sacharidy", "Tuky"];
const STEP_LABEL: Record<string, string> = {
  Bílkoviny: "Bílkovina",
  Sacharidy: "Sacharid",
  Tuky: "Tuk",
};

export function MealComposer({
  items,
  requiredScore,
}: {
  items: FoodItem[];
  requiredScore: number | null;
}) {
  const [selected, setSelected] = useState<Record<string, FoodItem | undefined>>(
    {}
  );
  const [extras, setExtras] = useState<Record<string, boolean>>({});
  // Which step's picker is expanded — "" means all collapsed.
  const [openStep, setOpenStep] = useState<string>(STEP_ORDER[0]);

  const byMacro = useMemo(() => {
    const map: Record<string, FoodItem[]> = {};
    for (const macro of STEP_ORDER) {
      map[macro] = items
        .filter((item) => item.macro === macro && item.score !== null)
        .sort((a, b) => (a.score ?? 0) - (b.score ?? 0));
    }
    return map;
  }, [items]);

  const extraItems = useMemo(
    () => items.filter((item) => item.score === null),
    [items]
  );

  const pick = (macro: string, item: FoodItem) => {
    const isSame = selected[macro]?.id === item.id;
    const nextSelected = { ...selected, [macro]: isSame ? undefined : item };
    setSelected(nextSelected);
    setOpenStep(
      isSame
        ? macro
        : (STEP_ORDER.find((m) => m !== macro && !nextSelected[m]) ?? "")
    );
  };

  const totalScore = STEP_ORDER.reduce(
    (sum, macro) => sum + (selected[macro]?.score ?? 0),
    0
  );
  const totalKcal =
    STEP_ORDER.reduce(
      (sum, macro) => sum + (selected[macro]?.energyKcal ?? 0),
      0
    ) +
    extraItems
      .filter((item) => extras[item.id])
      .reduce((sum, item) => sum + item.energyKcal, 0);

  const hasSelection = STEP_ORDER.some((macro) => selected[macro]);
  const isOver = requiredScore !== null && totalScore > requiredScore;
  const isDone = requiredScore !== null && totalScore === requiredScore;

  const meterPct =
    requiredScore && requiredScore > 0
      ? Math.min(100, (totalScore / requiredScore) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Progress
          value={meterPct}
          className="flex-1"
          indicatorClassName={isOver ? "bg-wine" : "bg-primary"}
        />
        <span
          className={`flex shrink-0 items-center gap-1 text-sm font-medium tabular-nums ${isOver ? "text-wine" : ""}`}
        >
          {isDone && <Check className="size-4" />}
          {totalScore} / {requiredScore ?? "—"}
        </span>
      </div>

      {STEP_ORDER.map((macro, index) => {
        const isOpen = openStep === macro;
        const current = selected[macro];
        return (
          <Collapsible
            key={macro}
            open={isOpen}
            onOpenChange={(open) => setOpenStep(open ? macro : "")}
          >
            <CollapsibleTrigger className="group/step flex w-full items-center gap-2 text-left">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-chip text-[10px] font-medium text-chip-foreground">
                {index + 1}
              </span>
              <h4 className="text-sm font-medium">{STEP_LABEL[macro]}</h4>
              {current && (
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Check className="size-3.5" />
                  {current.name}
                </span>
              )}
              <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[panel-open]/step:rotate-180" />
            </CollapsibleTrigger>
            <CollapsiblePanel>
              <div className="flex flex-col gap-1.5 pt-2">
                {byMacro[macro].map((item) => {
                  const isSelected = current?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => pick(macro, item)}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <Badge variant={isSelected ? "secondary" : "outline"}>
                          {item.score}
                        </Badge>
                        {item.name}
                        {item.portionNote && (
                          <span
                            className={
                              isSelected
                                ? "text-primary-foreground/60"
                                : "text-muted-foreground"
                            }
                          >
                            · {item.portionNote}
                          </span>
                        )}
                      </span>
                      <span
                        className={`shrink-0 tabular-nums ${isSelected ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                      >
                        {item.grams} g · {item.energyKcal} kcal
                      </span>
                    </button>
                  );
                })}
              </div>
            </CollapsiblePanel>
          </Collapsible>
        );
      })}

      {extraItems.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted-foreground">
            Na doplnění (volitelně)
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {extraItems.map((item) => {
              const active = !!extras[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setExtras((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${
                    active
                      ? "border-chip bg-chip text-chip-foreground"
                      : "border-border text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hasSelection && (
        <Card className="rounded-2xl bg-muted/50">
          <CardContent className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium">Celkem {totalKcal} kcal</span>
            <Button
              type="button"
              variant="ghost"
              size="xl"
              onClick={() => {
                setSelected({});
                setExtras({});
                setOpenStep(STEP_ORDER[0]);
              }}
            >
              Sestavit znovu
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
