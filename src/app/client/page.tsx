import Image from "next/image";
import { cookies } from "next/headers";
import Link from "next/link";

import { EmptyScheduleCard } from "@/components/client/empty-schedule-card";
import { EventList } from "@/components/client/event-row";
import { FormScoreOverview } from "@/components/client/form-score-overview";
import { IntakePromptCard } from "@/components/client/intake-prompt-card";
import { NextAvailableSlotCard } from "@/components/client/next-available-slot-card";
import { OrderMoreCard } from "@/components/client/order-more-card";
import { SlotReminderCard } from "@/components/client/slot-reminder-card";
import { ProgressLineChart } from "@/components/client/progress-line-chart";
import { LectureCard } from "@/components/lecture-card";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import {
  getClientServiceTypeIds,
  getFreedSlotForClient,
  getSlotReminderForClient,
} from "@/lib/db/queries/availability";
import { SLOT_REMINDER_SNOOZE_COOKIE } from "@/lib/constants";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import {
  getClientStats,
  getLastCompletedEventForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import {
  getClientRegisteredLectureIds,
  getPublishedUpcomingLectures,
} from "@/lib/db/queries/lectures";
import { getClientNutritionPlanAssignmentId } from "@/lib/db/queries/nutrition";
import { getBookableServices } from "@/lib/db/queries/services";
import { getMyTrainingAccess, hasTrainingAccess } from "@/lib/db/queries/training";
import { computeFormScore } from "@/lib/form-score";
import { cn } from "@/lib/utils";

function formatMonthDelta(delta: number) {
  if (delta === 0) return "stejně jako minulý měsíc";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${Math.abs(delta)} oproti minulému měsíci`;
}

// A bare "· 2" reads as a raw counter with no context if skimmed on its
// own (e.g. by a screen reader) — spelling out what's being counted, with
// correct Czech plural agreement, is friendlier without taking more space.
function upcomingCountLabel(count: number) {
  if (count === 1) return "1 termín";
  if (count >= 2 && count <= 4) return `${count} termíny`;
  return `${count} termínů`;
}

function HeroStat({
  value,
  label,
  caption,
}: {
  value: number | null;
  label: string;
  caption?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-3xl font-semibold tracking-tight text-primary-foreground">
        {value ?? "—"}
      </span>
      <span className="text-xs text-primary-foreground/60">{label}</span>
      {caption && (
        <span className="text-xs text-primary-foreground/60">{caption}</span>
      )}
    </div>
  );
}

export default async function ClientTodayPage() {
  const client = await getCurrentClient();
  const [bookableServices, clientServiceTypeIds] = await Promise.all([
    getBookableServices(),
    getClientServiceTypeIds(client.id),
  ]);
  const clientBookableServices = bookableServices.filter((s) => clientServiceTypeIds.has(s.id));

  const [
    upcomingEvents,
    stats,
    lastCompletedEvent,
    lectures,
    registeredLectureIds,
    anamnesis,
    nutritionPlanAssignmentId,
    trainingAccess,
    soonestSlot,
    inbodyMeasurements,
  ] = await Promise.all([
    getUpcomingEventsForClient(client.id),
    getClientStats(client.id),
    getLastCompletedEventForClient(client.id),
    getPublishedUpcomingLectures(),
    getClientRegisteredLectureIds(client.id),
    getMyAnamnesis(client.id),
    getClientNutritionPlanAssignmentId(),
    getMyTrainingAccess(),
    getFreedSlotForClient(clientBookableServices),
    getClientInbodyMeasurements(client.id),
  ]);

  // Skóre formy from the first InBody scan on (needs sex + birth date from
  // the anamnesis); a client without any scan, e.g. massage only, keeps the
  // completed-visits chart instead.
  const formScoreProfile = anamnesis
    ? { sex: anamnesis.sex, birthDate: anamnesis.birthDate }
    : null;
  const latestInbody = inbodyMeasurements.at(-1);
  const showFormScore =
    !!formScoreProfile && !!latestInbody && computeFormScore(formScoreProfile, latestInbody) !== null;

  // "Nejbližší termíny" is personal bookings only (calendar_events) — a
  // lecture/workshop is a different kind of thing (group, not 1:1), so it
  // gets its own dedicated spot instead (NextLectureCard, beside this).
  const nearestEvents = upcomingEvents.slice(0, 3);

  // "Nejbližší volné termíny" replaces the empty-schedule card for a client
  // with nothing booked — unless a freed-up last-minute slot is already on
  // offer (one offer at a time; that one is the more specific) or they hit
  // "Teď ne" recently (snooze cookie, see SlotReminderCard).
  const reminderSnoozed = (await cookies()).has(SLOT_REMINDER_SNOOZE_COOKIE);
  const slotReminder =
    nearestEvents.length === 0 && !soonestSlot && !reminderSnoozed
      ? await getSlotReminderForClient(client.id, clientBookableServices)
      : null;
  const reminderService = slotReminder
    ? clientBookableServices.find((s) => s.id === slotReminder.serviceTypeId)
    : undefined;

  // Powers EmptyScheduleCard below — only rendered when nearestEvents
  // (personal bookings) is empty. A registered lecture doesn't suppress it;
  // NextLectureCard is the dedicated spot for that, in the column beside
  // this one — hence nextRegisteredLecture staying null rather than wired up.
  const needsIntake = !anamnesis?.submittedByClientAt;
  const emptyScheduleContext = {
    hasActivePlan: !!nutritionPlanAssignmentId || hasTrainingAccess(trainingAccess),
    recentEvent:
      lastCompletedEvent?.serviceName && lastCompletedEvent.daysAgo <= 14
        ? { serviceName: lastCompletedEvent.serviceName, daysAgo: lastCompletedEvent.daysAgo }
        : null,
    nextRegisteredLecture: null,
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-6 sm:gap-10 sm:py-10">
      {needsIntake && <IntakePromptCard anamnesis={anamnesis} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="relative overflow-hidden rounded-3xl border-0 bg-primary text-primary-foreground">
          <CardContent className="relative flex flex-col gap-5 sm:gap-6">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-primary-foreground/60">Tvůj postup</span>
              <p className="flex items-center gap-2 text-sm text-primary-foreground/80">
                S tebou pracuje
                <span className="relative size-5 shrink-0 overflow-hidden rounded-full ring-1 ring-primary-foreground/20">
                  <Image
                    src="/photo-portrait.jpg"
                    alt="Martin Pavlovský"
                    fill
                    sizes="20px"
                    className="object-cover"
                  />
                </span>
                Martin Pavlovský.
              </p>
            </div>

            <div className="flex gap-4 border-t border-primary-foreground/10 pt-5 sm:gap-8 sm:pt-6">
              <HeroStat value={stats.daysSinceStart} label="dní v programu" />
              <HeroStat
                value={stats.trainingThisMonth}
                label="tréninků tento měsíc"
                caption={formatMonthDelta(stats.trainingMonthDelta)}
              />
              <HeroStat
                value={stats.totalCompleted}
                label="celkem absolvováno"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl bg-muted">
          <CardContent className="flex h-full flex-col justify-center gap-2">
            {showFormScore && formScoreProfile ? (
              <FormScoreOverview measurements={inbodyMeasurements} profile={formScoreProfile} />
            ) : (
              <>
                <span className="text-xs text-muted-foreground">Absolvované návštěvy</span>
                <ProgressLineChart points={stats.progressSeries} />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-3 sm:gap-4",
          lectures.length > 0 && "lg:grid-cols-[2fr_1fr]"
        )}
      >
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Nejbližší termíny
              {upcomingEvents.length > 0 && (
                <span className="ml-1.5 font-normal text-muted-foreground">
                  · {upcomingCountLabel(upcomingEvents.length)}
                </span>
              )}
            </h2>
            <Link
              href="/client/terminy"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Všechny termíny
            </Link>
          </div>
          {nearestEvents.length > 0 ? (
            <EventList events={nearestEvents} />
          ) : slotReminder && reminderService ? (
            <SlotReminderCard
              service={{
                id: reminderService.id,
                name: reminderService.name,
                priceCents: reminderService.priceCents,
                currency: "CZK",
                durationMinutes: reminderService.durationMinutes,
              }}
              slots={slotReminder.slots}
            />
          ) : (
            <EmptyScheduleCard context={emptyScheduleContext} />
          )}
          {soonestSlot && (
            <NextAvailableSlotCard
              serviceTypeId={soonestSlot.serviceTypeId}
              serviceName={soonestSlot.serviceName}
              startsAt={soonestSlot.startsAt}
              endsAt={soonestSlot.endsAt}
            />
          )}
          {/* mt-auto: with the grid row no longer pinned to items-start,
              this column stretches to match Přednášky's height (usually
              the taller one) — pushing the card to flush with its bottom
              instead of sitting right under NextAvailableSlotCard. */}
          <div className="mt-auto">
            <OrderMoreCard />
          </div>
        </section>
        {lectures.length > 0 && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Přednášky
              </h2>
              <Link
                href="/client/prednasky"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Vše
              </Link>
            </div>
            <LectureCard
              lecture={lectures[0]}
              href={`/client/prednasky/${lectures[0].id}`}
              isRegistered={registeredLectureIds.has(lectures[0].id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
