import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronDownIcon, Dumbbell } from "lucide-react";

import { ClientTrainingScheduleSections } from "@/components/client/training-schedule-sections";
import { TrainingWeekStrip } from "@/components/client/training-week-strip";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getWeekRange, todayDateString } from "@/lib/date";
import {
  getClientTrainingScheduleEntries,
  getClientTrainingScheduleForWeek,
  getMyTrainingAccess,
  getTrainingLogForPlans,
  getTrainingPlansForAssignments,
  hasTrainingAccess,
} from "@/lib/db/queries/training";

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

// The client zone's Trénink tab, shaped by what the client paid for (see
// getMyTrainingAccess):
//   osobní tréninky  — week strip, upcoming trainings (date + focus) and the
//                      diary of past ones with what was actually lifted;
//                      the rutiny stay with the trainer
//   tréninkový plán  — the full plans, no calendar or schedule
// A client with both sees both.
export default async function ClientTrainingPage({ searchParams }: PageProps<"/client/trenink">) {
  const client = await getCurrentClient();
  const access = await getMyTrainingAccess();
  if (!hasTrainingAccess(access)) notFound();

  const personal = access.personalAssignmentIds.length > 0;
  const { week } = await searchParams;
  const { monday, days } = getWeekRange(typeof week === "string" ? week : undefined);

  const [schedule, scheduleEntries, plansByAssignment] = await Promise.all([
    personal ? getClientTrainingScheduleForWeek(client.id, days) : null,
    personal ? getClientTrainingScheduleEntries(client.id) : [],
    // Bought the plan → every rutina the trainer built for this client,
    // whichever training service it's stored under.
    getTrainingPlansForAssignments(
      access.planAssignmentIds.length > 0 ? access.allTrainingAssignmentIds : []
    ),
  ]);

  // Diary: the past days' instance plans with their logged sets, keyed by
  // date (a plain object, it crosses into the client components).
  const today = todayDateString();
  const pastWithPlan = scheduleEntries.filter(
    (entry) => entry.date < today && entry.trainingPlanId
  );
  const logByPlan = await getTrainingLogForPlans(
    pastWithPlan.map((entry) => entry.trainingPlanId!)
  );
  const logByDate = Object.fromEntries(
    pastWithPlan.map((entry) => [entry.date, logByPlan.get(entry.trainingPlanId!) ?? []])
  );

  const plans = access.allTrainingAssignmentIds.flatMap((assignmentId) =>
    (plansByAssignment.get(assignmentId) ?? []).map((plan) => ({ plan, assignmentId }))
  );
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

      <h1 className="text-3xl font-medium tracking-tight">Trénink</h1>

      {personal && schedule && (
        <>
          <TrainingWeekStrip
            basePath="/client/trenink"
            monday={monday}
            days={days}
            entries={schedule}
            logByDate={logByDate}
          />
          <ClientTrainingScheduleSections entries={scheduleEntries} logByDate={logByDate} />
        </>
      )}

      {access.planAssignmentIds.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Tréninkové plány
          </h2>
          {plans.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Plán se připravuje, brzy ho tu najdeš.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {visiblePlans.map(({ plan, assignmentId }) => (
                <PlanRow key={plan.id} plan={plan} assignmentId={assignmentId} />
              ))}
              {restPlans.length > 0 && (
                <Collapsible className="flex flex-col gap-2">
                  <CollapsiblePanel>
                    <div className="flex flex-col gap-2">
                      {restPlans.map(({ plan, assignmentId }) => (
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
          )}
        </div>
      )}
    </div>
  );
}
