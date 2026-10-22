import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Dumbbell } from "lucide-react";

import {
  ClientTrainingSessions,
  type TrainingSession,
} from "@/components/client/training-schedule-sections";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { dateKeyLocal, formatCzechTime, todayDateString } from "@/lib/date";
import {
  getPastEventsForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import {
  getClientTrainingScheduleEntries,
  getMyTrainingAccess,
  getTrainingLogForPlans,
  getTrainingPlansForAssignments,
  hasTrainingAccess,
} from "@/lib/db/queries/training";

// One plan in "Moje plány" — a card in a two-column grid, opening the
// plan's full detail.
function PlanCard({
  plan,
  assignmentId,
}: {
  plan: { id: string; title: string; focus: string | null; notes: string | null };
  assignmentId: string;
}) {
  return (
    <Link href={`/client/trenink/${assignmentId}/${plan.id}`} className="h-full">
      <Card interactive className="h-full">
        <CardContent className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <Dumbbell className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-medium text-foreground">{plan.title}</span>
            {(plan.focus ?? plan.notes) && (
              <span className="line-clamp-2 text-sm text-muted-foreground">
                {plan.focus ?? plan.notes}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// Two-way switch shown only to a client with both services; plain links
// (?tab=plany), so the chosen view survives a reload and can be linked.
function ViewSwitch({ active }: { active: "treninky" | "plany" }) {
  const tabs = [
    { key: "treninky", label: "Tréninky", href: "/client/trenink" },
    { key: "plany", label: "Moje plány", href: "/client/trenink?tab=plany" },
  ] as const;
  return (
    <div className="flex w-fit gap-1 rounded-full bg-muted p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === active ? "page" : undefined}
          className={
            tab.key === active
              ? "rounded-full bg-background px-4 py-1.5 text-sm font-medium text-foreground shadow-sm"
              : "rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground"
          }
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

// The client zone's Trénink tab, by what the client paid for (see
// getMyTrainingAccess), in two clearly separate parts:
//   Tréninky    — osobní tréninky with Martin: the next training, the rest
//                 of the upcoming ones (date + focus) and the diary of past
//                 ones with what was actually lifted; rutiny stay private
//   Moje plány  — the tréninkový plán the client bought to train alone
// A client with both gets a switch between them; nobody is offered the
// other service here (Martin: no upselling inside the client zone).
export default async function ClientTrainingPage({ searchParams }: PageProps<"/client/trenink">) {
  const client = await getCurrentClient();
  const access = await getMyTrainingAccess();
  if (!hasTrainingAccess(access)) notFound();

  const hasSessions = access.personalAssignmentIds.length > 0;
  const hasPlans = access.planAssignmentIds.length > 0;
  const { tab } = await searchParams;
  const view: "treninky" | "plany" =
    !hasSessions || (hasPlans && tab === "plany") ? "plany" : "treninky";

  const [scheduleEntries, upcomingEvents, pastEvents, plansByAssignment] = await Promise.all([
    view === "treninky" ? getClientTrainingScheduleEntries(client.id) : [],
    view === "treninky" ? getUpcomingEventsForClient(client.id) : [],
    view === "treninky" ? getPastEventsForClient(client.id, 200) : [],
    // Bought the plan → every rutina the trainer built for this client,
    // whichever training service it's stored under.
    view === "plany" ? getTrainingPlansForAssignments(access.allTrainingAssignmentIds) : null,
  ]);

  // Diary: the past days' instance plans with their logged sets, keyed by
  // date (a plain object, it crosses into the client component).
  const today = todayDateString();
  const pastWithPlan = scheduleEntries.filter(
    (entry) => entry.date < today && entry.trainingPlanId
  );
  // (Logs for schedule-only days are fetched too but never shown: only
  // booked days make it into `sessions` below.)
  const logByPlan = await getTrainingLogForPlans(
    pastWithPlan.map((entry) => entry.trainingPlanId!)
  );
  const logByDate = Object.fromEntries(
    pastWithPlan.map((entry) => [entry.date, logByPlan.get(entry.trainingPlanId!) ?? []])
  );

  // Tréninky = only the booked osobní tréninky: a training is real when
  // it's booked (Martin, 2026-10). The admin schedule merely enriches a
  // booked day with its focus and, once it's past, the logged sets; days
  // that exist only in the schedule (e.g. a weekly recurrence) don't show.
  const entryByDate = new Map(scheduleEntries.map((entry) => [entry.date, entry]));
  const sessionsByDate = new Map<string, TrainingSession>();
  for (const event of [...upcomingEvents, ...pastEvents]) {
    if (event.serviceCategory !== "trenink" || event.status === "cancelled") continue;
    const date = dateKeyLocal(event.startsAt);
    if (!sessionsByDate.has(date)) {
      sessionsByDate.set(date, {
        date,
        time: formatCzechTime(event.startsAt),
        entry: entryByDate.get(date) ?? null,
      });
    }
  }
  const sessions = [...sessionsByDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  const plans = plansByAssignment
    ? access.allTrainingAssignmentIds.flatMap((assignmentId) =>
        (plansByAssignment.get(assignmentId) ?? []).map((plan) => ({ plan, assignmentId }))
      )
    : [];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-8">
      <Link
        href="/client"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Přehled
      </Link>

      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-medium tracking-tight">Trénink</h1>
        {hasSessions && hasPlans && <ViewSwitch active={view} />}
      </div>

      {view === "treninky" ? (
        <ClientTrainingSessions sessions={sessions} logByDate={logByDate} />
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Moje plány</h2>
          {plans.length === 0 ? (
            <p className="text-sm text-muted-foreground">Plán se připravuje, brzy ho tu najdeš.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {plans.map(({ plan, assignmentId }) => (
                <PlanCard key={plan.id} plan={plan} assignmentId={assignmentId} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
