import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronDownIcon, Dumbbell } from "lucide-react";

import { ClientTrainingScheduleSections } from "@/components/client/training-schedule-sections";
import { TrainingWeekStrip } from "@/components/client/training-week-strip";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getClientTrainingScheduleEntries,
  getClientTrainingScheduleForWeek,
  getTrainingPlansForAssignment,
} from "@/lib/db/queries/training";
import { getWeekRange } from "@/lib/date";

// Same "show a few, rest behind a collapsible" convention as the two
// tréninky sections below it and /client/mereni's measurement history.
const VISIBLE_PLAN_LIMIT = 3;

// Same row shape as ScheduleEntryRow (training-schedule-sections.tsx) —
// icon-in-circle + name + secondary line — so all three blocks on this
// page read as one consistent list style, not a grid of tiles next to two
// lists of rows.
function PlanRow({
  plan,
  assignmentId,
}: {
  plan: { id: string; title: string; focus: string | null; notes: string | null };
  assignmentId: string;
}) {
  return (
    <Link href={`/client/trenink/${assignmentId}/${plan.id}`}>
      <Card interactive>
        <CardContent className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <Dumbbell className="size-4" strokeWidth={1.5} />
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

export default async function ClientTrainingPlansPage({
  params,
  searchParams,
}: PageProps<"/client/trenink/[assignmentId]">) {
  const client = await getCurrentClient();
  const { assignmentId } = await params;
  const { week } = await searchParams;

  const plans = await getTrainingPlansForAssignment(assignmentId);
  if (plans.length === 0) notFound();

  const { monday, days } = getWeekRange(typeof week === "string" ? week : undefined);
  const [schedule, scheduleEntries] = await Promise.all([
    getClientTrainingScheduleForWeek(client.id, days),
    getClientTrainingScheduleEntries(client.id),
  ]);

  const visiblePlans = plans.slice(0, VISIBLE_PLAN_LIMIT);
  const restPlans = plans.slice(VISIBLE_PLAN_LIMIT);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-8">
      <Link
        href="/client"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Přehled
      </Link>

      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-medium tracking-tight">Tréninkové plány</h1>
        <TrainingWeekStrip
          basePath={`/client/trenink/${assignmentId}`}
          monday={monday}
          days={days}
          entries={schedule}
        />
      </div>

      <ClientTrainingScheduleSections entries={scheduleEntries} />

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Tréninkové plány
        </h2>
        <div className="flex flex-col gap-2">
          {visiblePlans.map((plan) => (
            <PlanRow key={plan.id} plan={plan} assignmentId={assignmentId} />
          ))}
          {restPlans.length > 0 && (
            // Panel before Trigger — see the same note in
            // training-schedule-sections.tsx — pins the toggle below the
            // revealed rows instead of between them and the visible ones.
            <Collapsible className="flex flex-col gap-2">
              <CollapsiblePanel>
                <div className="flex flex-col gap-2">
                  {restPlans.map((plan) => (
                    <PlanRow key={plan.id} plan={plan} assignmentId={assignmentId} />
                  ))}
                </div>
              </CollapsiblePanel>
              <CollapsibleTrigger className="group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                Více tréninkových plánů ({restPlans.length})
                <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
              </CollapsibleTrigger>
            </Collapsible>
          )}
        </div>
      </div>
    </div>
  );
}
