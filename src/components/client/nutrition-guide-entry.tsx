import Link from "next/link";
import { BookOpen, ChefHat, ChevronRight, type LucideIcon } from "lucide-react";

import { IconChip } from "@/design-system/atoms/icon-chip";
import { Card, CardContent } from "@/design-system/molecules/card";
import { cn } from "@/lib/utils";

// A way from the plan into one of its own sections (Průvodce výživou,
// Recepty): a card-sized button rather than a tab, so the section reads as
// a place you step into (and "Zpět na plán" out of), not a second view of
// the plan.
function PlanEntryCard({
  href,
  icon: Icon,
  title,
  description,
  className,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group rounded-card outline-none focus-visible:ring-3 focus-visible:ring-ring print:hidden", className)}
    >
      <Card interactive className="h-full">
        <CardContent className="flex h-full items-center gap-3">
          <IconChip size="lg">
            <Icon strokeWidth={1.5} />
          </IconChip>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-h3 text-foreground">{title}</span>
            <span className="text-sm text-muted-foreground">{description}</span>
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

export function NutritionGuideEntry({ assignmentId, className }: { assignmentId: string; className?: string }) {
  return (
    <PlanEntryCard
      href={`/client/plan/${assignmentId}/pruvodce`}
      icon={BookOpen}
      title="Průvodce výživou"
      description="Teorie k plánu: energie, makroživiny, spánek, pitný režim a další."
      className={className}
    />
  );
}

export function RecipesEntry({ assignmentId, className }: { assignmentId: string; className?: string }) {
  return (
    <PlanEntryCard
      href={`/client/plan/${assignmentId}/recepty`}
      icon={ChefHat}
      title="Recepty"
      description="Jídla podle tvého plánu, s tvými gramážemi."
      className={className}
    />
  );
}
