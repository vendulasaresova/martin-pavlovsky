import Link from "next/link";
import { notFound } from "next/navigation";
import { Dumbbell } from "lucide-react";

import { BookingSheet } from "@/components/client/booking-sheet";
import { ComingSoonFeatures, ComingSoonStep } from "@/components/client/plan-coming-soon";
import {
  ClientTrainingSessions,
  type TrainingSession,
} from "@/components/client/training-schedule-sections";
import { Card, CardContent } from "@/design-system/molecules/card";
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
import { IconChip } from "@/design-system/atoms/icon-chip";
import { BackLink } from "@/design-system/atoms/back-link";
import { ItemList } from "@/design-system/molecules/list-item";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";
import { TabsNav } from "@/design-system/molecules/tabs-nav";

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
          <IconChip>
            <Dumbbell className="size-4" strokeWidth={1.5} />
          </IconChip>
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

// Two-way switch shown only to a client with both services; links
// (?tab=plany), so the chosen view survives a reload and can be linked.
function ViewSwitch({ active }: { active: "treninky" | "plany" }) {
  return (
    <TabsNav
      aria-label="Zobrazení"
      items={[
        { label: "Tréninky", href: "/client/trenink", active: active === "treninky" },
        { label: "Moje plány", href: "/client/trenink?tab=plany", active: active === "plany" },
      ]}
    />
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
    <PageContainer>
      <BackLink href="/client">Přehled</BackLink>

      <div className="flex flex-col gap-4">
        <PageHeader
          title="Trénink"
          actions={
            <>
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
            </>
          }
        />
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
          <h2 className="text-h2 text-foreground">Moje plány</h2>
          {plans.length === 0 ? (
            // Same "připravuju" look as the Výživa tab before its plan is
            // published (NutritionComingSoon), just without the steps.
            <>
              <ItemList>
                <ComingSoonStep
                  icon={<Dumbbell strokeWidth={1.5} />}
                  title="Plán připravuju"
                  description="Až bude hotový, dám ti vědět e-mailem a najdeš ho přesně tady."
                />
              </ItemList>
              <ComingSoonFeatures
                items={[
                  "Tréninky rozepsané cvik po cviku",
                  "Série, opakování, pauzy a intenzita u každého cviku",
                  "Po ruce v telefonu přímo v posilovně",
                ]}
              />
            </>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {plans.map(({ plan, assignmentId }) => (
                <PlanCard key={plan.id} plan={plan} assignmentId={assignmentId} />
              ))}
            </div>
          )}
        </section>
      )}
    </PageContainer>
  );
}
