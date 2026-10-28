import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Dumbbell } from "lucide-react";

import { BookingSheet } from "@/components/client/booking-sheet";
import {
  ClientTrainingSessions,
  type TrainingSession,
} from "@/components/client/training-schedule-sections";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { dateKeyLocal, formatCzechTime, todayDateString } from "@/lib/date";
import { getBookableServices } from "@/lib/db/queries/services";
import {
  getPastEventsForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import {
  getClientExerciseNotes,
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

  const [upcomingEvents, pastEvents, plansByAssignment, bookableServices] = await Promise.all([
    view === "treninky" ? getUpcomingEventsForClient(client.id) : [],
    view === "treninky" ? getPastEventsForClient(client.id, 200) : [],
    // Bought the plan → every rutina the trainer built for this client,
    // whichever training service it's stored under.
    view === "plany" ? getTrainingPlansForAssignments(access.allTrainingAssignmentIds) : null,
    // For the "Rezervovat trénink" button below — only fetched when it'll
    // actually be shown (hasSessions means the client already has the
    // bookable osobní trénink service, same no-upselling reasoning as the
    // page comment above).
    hasSessions ? getBookableServices() : [],
  ]);
  const trainingServices = bookableServices
    .filter((s) => s.category === "trenink")
    .map((s) => ({
      id: s.id,
      name: s.name,
      priceCents: s.priceCents,
      currency: "CZK",
      durationMinutes: s.durationMinutes,
    }));

  // Tréninky = only the booked osobní tréninky: a training is real when
  // it's booked (Martin, 2026-10). Each booking may carry its own content
  // (calendar_events.training_plan_id): the focus shows ahead of time, the
  // logged sets make up the diary once it's past. One per date.
  const today = todayDateString();
  const sessionsByDate = new Map<string, TrainingSession & { trainingPlanId: string | null }>();
  for (const event of [...upcomingEvents, ...pastEvents]) {
    if (event.serviceCategory !== "trenink" || event.status === "cancelled") continue;
    const date = dateKeyLocal(event.startsAt);
    if (sessionsByDate.has(date)) continue;
    sessionsByDate.set(date, {
      date,
      time: formatCzechTime(event.startsAt),
      focus: event.trainingFocus,
      trainingPlanId: event.trainingPlanId,
    });
  }
  const sessions = [...sessionsByDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  // Diary: past bookings' content with the logged sets, keyed by date (a
  // plain object, it crosses into the client component).
  const pastWithContent = sessions.filter(
    (session) => session.date < today && session.trainingPlanId
  );
  const logByPlan = await getTrainingLogForPlans(
    pastWithContent.map((session) => session.trainingPlanId!)
  );
  const logByDate = Object.fromEntries(
    pastWithContent.map((session) => [session.date, logByPlan.get(session.trainingPlanId!) ?? []])
  );

  // Per past training and cvik: the change in its heaviest logged working
  // set against the previous training that had that cvik logged (shown as
  // "▲ +2,5 kg" in the diary).
  const progressByDate: Record<string, Record<string, number>> = {};
  const lastMaxByExercise = new Map<string, number>();
  for (const session of pastWithContent) {
    for (const exercise of logByDate[session.date] ?? []) {
      const weights = exercise.sets
        .filter((set) => !set.isWarmup && set.actualWeightKg !== null)
        .map((set) => set.actualWeightKg!);
      if (weights.length === 0) continue;
      const max = Math.max(...weights);
      const previous = lastMaxByExercise.get(exercise.name);
      if (previous !== undefined) {
        (progressByDate[session.date] ??= {})[exercise.name] = max - previous;
      }
      lastMaxByExercise.set(exercise.name, max);
    }
  }

  // The trainer's vzkazy per cvik (RLS only returns these to the client).
  const clientNotes = view === "treninky" ? (await getClientExerciseNotes(client.id)).client : {};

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-medium tracking-tight">Trénink</h1>
          {/* Visible regardless of which view is active below — the
              ability to book belongs to having the service, not to
              whichever tab (Tréninky/Moje plány) happens to be open. */}
          {hasSessions && (
            <BookingSheet
              services={trainingServices}
              triggerLabel="Rezervovat trénink"
              triggerVariant="outline"
            />
          )}
        </div>
        {hasSessions && hasPlans && <ViewSwitch active={view} />}
      </div>

      {view === "treninky" ? (
        <ClientTrainingSessions
          sessions={sessions}
          logByDate={logByDate}
          progressByDate={progressByDate}
          clientNotes={clientNotes}
        />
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
