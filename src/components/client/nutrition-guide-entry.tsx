import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";

import { IconChip } from "@/design-system/atoms/icon-chip";
import { Card, CardContent } from "@/design-system/molecules/card";

// The way into Průvodce výživou (/client/plan/[id]/pruvodce) from the plan —
// a card-sized button rather than a tab, so the guide reads as its own
// section you step into (and "Zpět na plán" out of), not a second view of
// the plan.
export function NutritionGuideEntry({ assignmentId }: { assignmentId: string }) {
  return (
    <Link
      href={`/client/plan/${assignmentId}/pruvodce`}
      className="group rounded-card outline-none focus-visible:ring-3 focus-visible:ring-ring print:hidden"
    >
      <Card interactive>
        <CardContent className="flex items-center gap-3">
          <IconChip size="lg">
            <BookOpen strokeWidth={1.5} />
          </IconChip>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-h3 text-foreground">Průvodce výživou</span>
            <span className="text-sm text-muted-foreground">
              Teorie k plánu: energie, makroživiny, spánek, pitný režim a další.
            </span>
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
