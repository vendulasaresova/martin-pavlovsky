import Link from "next/link";
import { ChevronDownIcon, ClipboardList } from "lucide-react";

import { AddTrainingPlanButton } from "@/components/admin/add-training-plan-button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { TrainingPlanSummary } from "@/lib/db/queries/training";

// Same row shape as ScheduleEntryRow (client-training-schedule-sections.tsx)
// — icon-in-circle + name + secondary line — so this reads as a natural
// continuation of the Budoucí/Absolvované tréninky sections right above it,
// not a visually separate little card of pill buttons. ClipboardList (not
// Dumbbell, already used for a scheduled day) reads as "a plan" rather than
// "a workout".
function PlanRow({ clientId, plan }: { clientId: string; plan: TrainingPlanSummary }) {
  return (
    <Link href={`/admin/clients/${clientId}/training-plans/${plan.id}`}>
      <Card interactive>
        <CardContent className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <ClipboardList className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium text-foreground">{plan.title}</span>
            {(plan.focus ?? plan.notes) && (
              <span className="truncate text-xs text-muted-foreground">
                {plan.focus ?? plan.notes}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// Same "show a few, rest behind a collapsible" convention as the
// Budoucí/Absolvované tréninky sections (client-training-schedule-sections.tsx).
const VISIBLE_PLAN_LIMIT = 3;

export function TrainingPlansSection({
  clientId,
  assignmentId,
  plans,
  paid = true,
}: {
  clientId: string;
  assignmentId: string;
  plans: TrainingPlanSummary[];
  paid?: boolean;
}) {
  const visible = plans.slice(0, VISIBLE_PLAN_LIMIT);
  const rest = plans.slice(VISIBLE_PLAN_LIMIT);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-muted-foreground">Tréninkové plány</h3>
        <AddTrainingPlanButton
          assignmentId={assignmentId}
          nextIndex={plans.length + 1}
          paid={paid}
        />
      </div>
      {visible.map((plan) => (
        <PlanRow key={plan.id} clientId={clientId} plan={plan} />
      ))}
      {rest.length > 0 && (
        // Panel before Trigger — see the same note in
        // client-training-schedule-sections.tsx's sibling sections — pins
        // the toggle below the revealed rows instead of between them and
        // the visible ones.
        <Collapsible className="flex flex-col gap-2">
          <CollapsiblePanel>
            <div className="flex flex-col gap-2">
              {rest.map((plan) => (
                <PlanRow key={plan.id} clientId={clientId} plan={plan} />
              ))}
            </div>
          </CollapsiblePanel>
          <CollapsibleTrigger className="group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
            Více tréninkových plánů ({rest.length})
            <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
          </CollapsibleTrigger>
        </Collapsible>
      )}
    </div>
  );
}
