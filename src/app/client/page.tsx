import Image from "next/image";
import Link from "next/link";

import { EventList, type ClientEvent } from "@/components/client/event-row";
import { NextLectureCard } from "@/components/client/next-lecture-card";
import { InbodyRadarChart } from "@/components/inbody-radar-chart";
import { Tile } from "@/components/ui/tile";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import {
  getClientStats,
  getLastCompletedEventForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import {
  getClientInbodyMeasurements,
  type ClientInbodyMeasurement,
} from "@/lib/db/queries/inbody";
import {
  getClientRegisteredLectureIds,
  getPublishedUpcomingLectures,
  type Lecture,
} from "@/lib/db/queries/lectures";
import { getClientMeasurements } from "@/lib/db/queries/measurements";
import { formatGoalProgress } from "@/lib/goal";
import { cn } from "@/lib/utils";

// A registered lecture shows up in "Nejbližší termíny" alongside real
// calendar_events — it genuinely is one, from the client's point of view.
// endsAt falls back to startsAt since lectures.endsAt is nullable (unlike
// calendar_events', which never is) — ClientEvent needs a real Date there.
function lectureToClientEvent(lecture: Lecture): ClientEvent {
  return {
    id: `lecture-${lecture.id}`,
    startsAt: lecture.startsAt,
    endsAt: lecture.endsAt ?? lecture.startsAt,
    status: "booked",
    clientMessage: null,
    serviceName: lecture.title,
    serviceCategory: null,
    priceCents: lecture.priceCents,
    currency: lecture.priceCents !== null ? "CZK" : null,
  };
}

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

function formatWeightDelta(deltaKg: number) {
  if (deltaKg === 0) return "beze změny oproti poslednímu měření";
  const sign = deltaKg > 0 ? "+" : "−";
  return `${sign}${formatWeight(Math.abs(deltaKg))} kg oproti poslednímu měření`;
}

function formatMonthDelta(delta: number) {
  if (delta === 0) return "stejně jako minulý měsíc";
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${Math.abs(delta)} oproti minulému měsíci`;
}

function formatDaysAgo(days: number) {
  if (days === 0) return "Dnes";
  if (days === 1) return "Včera";
  // "před" governs the instrumental case, which for "den" stays "dny" in
  // the plural no matter the count (unlike nominative, which splits into
  // dny/dní above 4) — "před 7 dní" would be a genitive/instrumental mix-up.
  return `Před ${days} dny`;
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

// InBody chart gets its own full-width row when present. Weight/visit
// always get their own row below, regardless (they already render "—"
// placeholders with no data, so there's no equivalent "hide the row" case
// for them).
function MetricsRow({
  weightTile,
  visitTile,
  inbodyMeasurements,
  sex,
  birthDate,
}: {
  weightTile: React.ReactNode;
  visitTile: React.ReactNode;
  inbodyMeasurements: ClientInbodyMeasurement[];
  sex: string | null;
  birthDate: string | null;
}) {
  const hasChart = inbodyMeasurements.length > 0;

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {hasChart && (
        <Tile title="InBody" href="/client/mereni">
          <InbodyRadarChart
            measurements={inbodyMeasurements}
            sex={sex}
            birthDate={birthDate}
            showLegend={false}
          />
        </Tile>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {weightTile}
        {visitTile}
      </div>
    </div>
  );
}

export default async function ClientTodayPage() {
  const client = await getCurrentClient();

  const [
    upcomingEvents,
    stats,
    measurements,
    lastCompletedEvent,
    inbodyMeasurements,
    lectures,
    registeredLectureIds,
    anamnesis,
  ] = await Promise.all([
    getUpcomingEventsForClient(client.id),
    getClientStats(client.id),
    getClientMeasurements(client.id),
    getLastCompletedEventForClient(client.id),
    getClientInbodyMeasurements(client.id),
    getPublishedUpcomingLectures(),
    getClientRegisteredLectureIds(client.id),
    getMyAnamnesis(client.id),
  ]);

  // Registered lectures belong in "Nejbližší termíny" too — merged with the
  // real calendar_events and re-sorted, not just appended, so the nearest-3
  // slice below still reflects true chronological order.
  const registeredLectureEvents = lectures
    .filter((lecture) => registeredLectureIds.has(lecture.id))
    .map(lectureToClientEvent);
  const allUpcomingEvents = [...upcomingEvents, ...registeredLectureEvents].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime()
  );
  const nearestEvents = allUpcomingEvents.slice(0, 3);

  const latestMeasurement = measurements.at(-1) ?? null;
  const previousMeasurement = measurements.at(-2) ?? null;
  const weightDelta =
    latestMeasurement && previousMeasurement
      ? latestMeasurement.weightKg - previousMeasurement.weightKg
      : null;

  const daysSinceLastVisit = lastCompletedEvent?.daysAgo ?? null;
  const goalProgress = formatGoalProgress(
    anamnesis?.primaryGoal ?? null,
    anamnesis?.targetWeightKg ?? null,
    latestMeasurement?.weightKg ?? null
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-6 sm:gap-10 sm:py-10">
      <Card className="relative overflow-hidden rounded-3xl border-0 bg-primary text-primary-foreground">
        <CardContent className="relative flex flex-col gap-5 sm:gap-6">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-primary-foreground/60">Tvůj postup</span>
            <p className="flex items-center gap-2 text-sm text-primary-foreground/80">
              <span className="relative size-5 shrink-0 overflow-hidden rounded-full ring-1 ring-primary-foreground/20">
                <Image
                  src="/photo-portrait.jpg"
                  alt="Martin Pavlovský"
                  fill
                  sizes="20px"
                  className="object-cover"
                />
              </span>
              S tebou pracuje Martin Pavlovský, trenér &amp; masér.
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

      <MetricsRow
        inbodyMeasurements={inbodyMeasurements}
        sex={anamnesis?.sex ?? null}
        birthDate={anamnesis?.birthDate ?? null}
        weightTile={
          <Tile title="Aktuální hmotnost" href="/client/mereni">
            <span className="text-2xl font-semibold tracking-tight text-foreground">
              {latestMeasurement !== null
                ? `${formatWeight(latestMeasurement.weightKg)} kg`
                : "—"}
            </span>
            {weightDelta !== null && (
              <span className="text-xs text-muted-foreground">
                {formatWeightDelta(weightDelta)}
              </span>
            )}
            {goalProgress && (
              <span className="text-xs text-muted-foreground">{goalProgress}</span>
            )}
          </Tile>
        }
        visitTile={
          <Tile title="Poslední návštěva" href="/client/terminy">
            <span className="text-2xl font-semibold tracking-tight text-foreground">
              {daysSinceLastVisit !== null
                ? formatDaysAgo(daysSinceLastVisit)
                : "—"}
            </span>
            {lastCompletedEvent?.serviceName && (
              <span className="text-xs text-muted-foreground">
                {lastCompletedEvent.serviceName}
              </span>
            )}
          </Tile>
        }
      />

      <div
        className={cn(
          "grid grid-cols-1 gap-3 sm:gap-4",
          lectures.length > 0 && "lg:grid-cols-[2fr_1fr] lg:items-start"
        )}
      >
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Nejbližší termíny
              {allUpcomingEvents.length > 0 && (
                <span className="ml-1.5 font-normal text-muted-foreground">
                  · {allUpcomingEvents.length}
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
          ) : (
            <Card className="rounded-2xl border-dashed">
              <CardContent className="text-sm text-muted-foreground">
                Zatím nemáš naplánovaný žádný termín.
              </CardContent>
            </Card>
          )}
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
            <NextLectureCard
              lecture={lectures[0]}
              isRegistered={registeredLectureIds.has(lectures[0].id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
