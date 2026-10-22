"use client";

import { useState } from "react";
import { ChevronRight, Dumbbell } from "lucide-react";

import { DayDetailSheet, TIME_OF_DAY_LABEL } from "@/components/client/training-week-strip";
import { ShowMoreList } from "@/components/show-more-list";
import { Card, CardContent } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { formatCzechDate, todayDateString } from "@/lib/date";
import type { TrainingLogExercise, TrainingScheduleEntry } from "@/lib/db/queries/training";
import { cn } from "@/lib/utils";

function exerciseCountLabel(count: number) {
  if (count === 1) return "1 cvik";
  if (count >= 2 && count <= 4) return `${count} cviky`;
  return `${count} cviků`;
}

// One training day in the Tréninky view: a booked osobní trénink (with its
// time) and/or a day the trainer planned in the admin schedule (with its
// focus), merged by date on the page (see /client/trenink).
export type TrainingSession = {
  date: string; // "YYYY-MM-DD"
  time: string | null; // "9:00" when booked
  entry: TrainingScheduleEntry | null;
};

function sessionFocus(session: TrainingSession) {
  const entry = session.entry;
  if (!entry) return null;
  return entry.trainingPlanId ? (entry.planFocus ?? entry.planTitle) : entry.note;
}

function sessionWhen(session: TrainingSession) {
  const timeOfDay = session.entry?.timeOfDay;
  return session.time ?? (timeOfDay ? TIME_OF_DAY_LABEL[timeOfDay].toLowerCase() : null);
}

function SessionRow({
  session,
  summary,
  faded,
  onOpen,
}: {
  session: TrainingSession;
  summary?: string;
  faded: boolean;
  onOpen: (date: string) => void;
}) {
  const when = sessionWhen(session);
  return (
    <button type="button" className="w-full text-left" onClick={() => onOpen(session.date)}>
      <Card interactive className={cn(faded && "opacity-60")}>
        <CardContent className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <Dumbbell className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium text-foreground">
              {formatCzechDate(session.date)}
              {when && <span className="font-normal text-muted-foreground"> · {when}</span>}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {[sessionFocus(session), summary].filter(Boolean).join(" · ") || "Osobní trénink"}
            </span>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </CardContent>
      </Card>
    </button>
  );
}

// The "Tréninky" part of the client's Trénink tab (osobní tréninky): the
// next training as its own card, the rest of the upcoming ones (date +
// focus only, the rutina stays with the trainer) and the diary of past
// trainings, each opening the day sheet with what was actually lifted.
export function ClientTrainingSessions({
  sessions,
  logByDate,
}: {
  sessions: TrainingSession[]; // ascending by date
  logByDate: Record<string, TrainingLogExercise[]>;
}) {
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const today = todayDateString();
  const upcoming = sessions.filter((session) => session.date >= today);
  const [next, ...laterUpcoming] = upcoming;
  const past = sessions
    .filter((session) => session.date < today)
    .slice()
    .reverse();
  const nextWhen = next ? sessionWhen(next) : null;
  const nextFocus = next ? sessionFocus(next) : null;

  return (
    <div className="flex flex-col gap-8">
      {next ? (
        <button type="button" className="w-full text-left" onClick={() => setActiveDate(next.date)}>
          <Card interactive elevated className="[--card-spacing:--spacing(6)]">
            <CardContent className="flex flex-col gap-2">
              <Eyebrow>Další trénink</Eyebrow>
              <span className="text-xl font-medium tracking-tight text-foreground">
                {formatCzechDate(next.date)}
                {nextWhen && <span className="text-muted-foreground"> · {nextWhen}</span>}
              </span>
              {nextFocus && (
                <span className="text-sm text-muted-foreground">Zaměření: {nextFocus}</span>
              )}
            </CardContent>
          </Card>
        </button>
      ) : (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="text-sm text-muted-foreground">
            Další trénink zatím není naplánovaný.
          </CardContent>
        </Card>
      )}

      {laterUpcoming.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Naplánované</h2>
          <ShowMoreList
            items={laterUpcoming}
            renderItem={(session) => (
              <SessionRow key={session.date} session={session} faded={false} onOpen={setActiveDate} />
            )}
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">Deník</h2>
        {past.length === 0 ? (
          <p className="text-sm text-muted-foreground">Zatím žádný odcvičený trénink.</p>
        ) : (
          <ShowMoreList
            items={past}
            renderItem={(session) => {
              const log = logByDate[session.date];
              return (
                <SessionRow
                  key={session.date}
                  session={session}
                  summary={log && log.length > 0 ? exerciseCountLabel(log.length) : undefined}
                  faded
                  onOpen={setActiveDate}
                />
              );
            }}
          />
        )}
      </section>

      <DayDetailSheet
        date={activeDate}
        entry={
          activeDate
            ? (sessions.find((session) => session.date === activeDate)?.entry ?? undefined)
            : undefined
        }
        log={activeDate ? logByDate[activeDate] : undefined}
        onOpenChange={(open) => {
          if (!open) setActiveDate(null);
        }}
      />
    </div>
  );
}
