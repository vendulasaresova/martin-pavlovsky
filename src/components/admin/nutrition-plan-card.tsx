"use client";

import Link from "next/link";

import { setNutritionPlanStatus } from "@/app/admin/clients/[id]/nutrition-plan/[planId]/actions";
import { Badge } from "@/design-system/atoms/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { FormSelect } from "@/design-system/molecules/form-select";
import { MacroSplitRing } from "@/components/nutrition-macro-ring";
import { StatusBadge } from "@/design-system/molecules/status-badge";

const STATUS_OPTIONS = [
  { value: "active", label: "Aktivní" },
  { value: "archived", label: "Archivováno" },
];

// One plan tile — a service can carry several at once (see
// nutritionPlans.status, schema.ts), so this is per-plan, not per-service.
// "Nový plán" lives above the tiles on the client overview page (reuses
// AddNutritionPlanDialog, the same flow as the very first plan), not here —
// this tile only ever edits or archives the one plan it already shows.
// Stretched-link card: the whole tile lifts on hover and is clickable
// (Link absolutely covers it), but the status select needs its own click
// that doesn't also navigate — it sits on top via relative + z-10, same
// "escape hatch above a stretched link" pattern as any card with one
// actionable area plus a secondary control. Same top-right select-and-
// autoSubmit pattern as a service's status on the client overview
// (STATUS_OPTIONS/FormSelect there).
export function NutritionPlanCard({
  clientId,
  planId,
  title,
  status,
  publishedAt,
  planSummary,
}: {
  clientId: string;
  planId: string;
  title: string;
  status: "active" | "archived";
  // Null = koncept, the client doesn't see it yet (published from the editor).
  publishedAt: string | null;
  planSummary: {
    dailyKcal: number;
    proteinG: number;
    carbG: number;
    fatG: number;
    mealTypes: string[];
  };
}) {
  return (
    <Card interactive className="relative">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CardTitle>{title}</CardTitle>
            {!publishedAt && <StatusBadge status="draft" />}
          </div>
          <form action={setNutritionPlanStatus.bind(null, planId)}>
            <FormSelect
              name="status"
              defaultValue={status}
              placeholder="Stav"
              options={STATUS_OPTIONS}
              autoSubmit
              className="relative z-10"
            />
          </form>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3">
        <Link
          href={`/admin/clients/${clientId}/nutrition-plan/${planId}`}
          className="absolute inset-0"
          aria-label={`Upravit ${title}`}
        />
        <MacroSplitRing
          dailyKcal={planSummary.dailyKcal}
          proteinG={planSummary.proteinG}
          carbG={planSummary.carbG}
          fatG={planSummary.fatG}
          size="sm"
        />
        {planSummary.mealTypes.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {planSummary.mealTypes.map((mealType) => (
              <Badge key={mealType} variant="outline">
                {mealType}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
