import { ClipboardList } from "lucide-react";

import { AddTrainingPlanButton } from "@/components/admin/add-training-plan-button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/design-system/molecules/collapsible";
import type { TrainingPlanSummary } from "@/lib/db/queries/training";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { DisclosureButton } from "@/design-system/atoms/disclosure-button";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { StatusBadge } from "@/design-system/molecules/status-badge";

// Same row shape as ScheduleEntryRow (client-training-schedule-sections.tsx)
// — icon-in-circle + name + secondary line — so this reads as a natural
// continuation of the Budoucí/Absolvované tréninky sections right above it,
// not a visually separate little card of pill buttons. ClipboardList (not
// Dumbbell, already used for a scheduled day) reads as "a plan" rather than
// "a workout".
function PlanRow({ clientId, plan }: { clientId: string; plan: TrainingPlanSummary }) {
  return (
    <ListItem
      href={`/admin/clients/${clientId}/training-plans/${plan.id}`}
      leading={
        <IconChip size="sm">
          <ClipboardList className="size-4" strokeWidth={1.5} />
        </IconChip>
      }
      title={plan.title}
      // Koncept: the client doesn't see it until it's published in the editor.
      meta={!plan.publishedAt && <StatusBadge status="draft" />}
      description={plan.focus ?? plan.notes}
    />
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
        <h3 className="text-h4 text-muted-foreground">Tréninkové plány</h3>
        <AddTrainingPlanButton
          assignmentId={assignmentId}
          nextIndex={plans.length + 1}
          paid={paid}
        />
      </div>
      <ItemList variant="divided">
        {visible.map((plan) => (
          <PlanRow key={plan.id} clientId={clientId} plan={plan} />
        ))}
      </ItemList>
      {rest.length > 0 && (
        // Panel before Trigger — see the same note in
        // client-training-schedule-sections.tsx's sibling sections — pins
        // the toggle below the revealed rows instead of between them and
        // the visible ones.
        <Collapsible className="flex flex-col gap-2">
          <CollapsiblePanel>
            <ItemList variant="divided">
              {rest.map((plan) => (
                <PlanRow key={plan.id} clientId={clientId} plan={plan} />
              ))}
            </ItemList>
          </CollapsiblePanel>
          <CollapsibleTrigger render={<DisclosureButton />}>
            Více tréninkových plánů ({rest.length})
          </CollapsibleTrigger>
        </Collapsible>
      )}
    </div>
  );
}
