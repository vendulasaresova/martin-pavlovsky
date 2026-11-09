"use client";

import { useState } from "react";
import { ChevronDown, Dumbbell, Eye } from "lucide-react";

import { ShowMoreList } from "@/design-system/molecules/show-more-list";
import { Card, CardContent } from "@/design-system/molecules/card";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { formatCzechDate, todayDateString } from "@/lib/date";
import type { TrainingLogExercise } from "@/lib/db/queries/training";
import { cn } from "@/lib/utils";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { ListItem } from "@/design-system/molecules/list-item";

// One booked osobní trénink in the Tréninky view (see /client/trenink):
// when it is and, once the trainer has prepared its content, its focus.
export type TrainingSession = {
  date: string; // "YYYY-MM-DD"
  time: string; // "09:00"
  focus: string | null;
};

function exerciseCountLabel(count: number) {
  if (count === 1) return "1 cvik";
  if (count >= 2 && count <= 4) return `${count} cviky`;
  return `${count} cviků`;
}

const fmtKg = (kg: number) => kg.toLocaleString("cs-CZ", { maximumFractionDigits: 2 });

// An upcoming training: everything the client needs is in the row itself
// (date, time, focus) — the content stays with the trainer, so there's
// nothing to open.
function UpcomingRow({ session }: { session: TrainingSession }) {
  return (
    <ListItem
      leading={
        <IconChip size="sm">
          <Dumbbell className="size-4" strokeWidth={1.5} />
        </IconChip>
      }
      title={
        <>
          {formatCzechDate(session.date)}
          <span className="font-normal text-muted-foreground"> · {session.time}</span>
        </>
      }
      description={session.focus ?? "Osobní trénink"}
    />
  );
}

// One past training in the Deník, expanding in place: each cvik with its
// logged séries (kg × opakování · RPE), the change in its heaviest working
// set against the previous training, and the trainer's vzkaz for that cvik.
function DiaryRow({
  session,
  log,
  progress,
  clientNotes,
}: {
  session: TrainingSession;
  log: TrainingLogExercise[] | undefined;
  progress: Record<string, number> | undefined;
  clientNotes: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const logged = !!log?.some((exercise) =>
    exercise.sets.some(
      (set) => set.actualWeightKg !== null || set.actualReps !== null || set.actualRpe !== null
    )
  );

  return (
    <Card>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="w-full text-left"
      >
        <CardContent className="flex items-center gap-3">
          <IconChip size="sm">
            <Dumbbell className="size-4" strokeWidth={1.5} />
          </IconChip>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium text-foreground">
              {formatCzechDate(session.date)}
              <span className="font-normal text-muted-foreground"> · {session.time}</span>
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {[
                session.focus ?? "Osobní trénink",
                log && log.length > 0 ? exerciseCountLabel(log.length) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </CardContent>
      </button>

      {open && (
        <CardContent className="border-t pt-4">
          {!logged || !log ? (
            <p className="text-sm text-muted-foreground">
              Odcvičené série k tomuto tréninku zatím nejsou zapsané.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {log.map((exercise, i) => {
                const delta = progress?.[exercise.name];
                const vzkaz = clientNotes[exercise.name];
                let workingNumber = 0;
                return (
                  <div key={`${exercise.name}-${i}`} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">{exercise.name}</span>
                      {delta !== undefined && delta !== 0 && (
                        <span
                          className={cn(
                            "shrink-0 text-xs font-medium tabular-nums",
                            delta > 0
                              ? "text-success"
                              : "text-muted-foreground"
                          )}
                        >
                          {delta > 0 ? "▲ +" : "▼ −"}
                          {fmtKg(Math.abs(delta))} kg
                        </span>
                      )}
                    </div>
                    {vzkaz && (
                      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <Eye className="mt-0.5 size-3.5 shrink-0" />
                        <span className="whitespace-pre-wrap">{vzkaz}</span>
                      </p>
                    )}
                    <ul className="flex flex-col gap-1 text-sm">
                      {exercise.sets.map((set, j) => {
                        const label = set.isWarmup ? "W" : String(++workingNumber);
                        const weight =
                          set.actualWeightKg !== null ? `${fmtKg(set.actualWeightKg)} kg` : null;
                        const value =
                          weight && set.actualReps !== null
                            ? `${weight} × ${set.actualReps}`
                            : (weight ?? (set.actualReps !== null ? `${set.actualReps} opak.` : null));
                        return (
                          <li key={j} className="flex items-baseline gap-3">
                            <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">
                              {label}
                            </span>
                            <span className="tabular-nums text-foreground">
                              {value ?? "—"}
                              {set.actualRpe && (
                                <span className="text-muted-foreground">
                                  {" "}
                                  · RPE {set.actualRpe.replace(".", ",")}
                                </span>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

// The "Tréninky" part of the client's Trénink tab (osobní tréninky): the
// next training as a prominent card, the rest of the upcoming ones (date +
// focus only, nothing to open — the content stays with the trainer) and
// the diary of past trainings, each expanding in place.
export function ClientTrainingSessions({
  sessions,
  logByDate,
  progressByDate,
  clientNotes,
}: {
  sessions: TrainingSession[]; // ascending by date
  logByDate: Record<string, TrainingLogExercise[]>;
  progressByDate: Record<string, Record<string, number>>;
  clientNotes: Record<string, string>;
}) {
  const today = todayDateString();
  const upcoming = sessions.filter((session) => session.date >= today);
  const [next, ...laterUpcoming] = upcoming;
  const past = sessions
    .filter((session) => session.date < today)
    .slice()
    .reverse();

  return (
    <div className="flex flex-col gap-8">
      {next ? (
        <Card className="[--card-spacing:--spacing(6)]">
          <CardContent className="flex flex-col gap-2">
            <Eyebrow>Další trénink</Eyebrow>
            <span className="text-h2 text-foreground">
              {formatCzechDate(next.date)}
              <span className="text-muted-foreground"> · {next.time}</span>
            </span>
            {next.focus && (
              <span className="text-sm text-muted-foreground">Zaměření: {next.focus}</span>
            )}
          </CardContent>
        </Card>
      ) : (
        <EmptyState variant="card">
            Další trénink zatím není naplánovaný.
          </EmptyState>
      )}

      {laterUpcoming.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-h2 text-foreground">Naplánované</h2>
          <ShowMoreList
            items={laterUpcoming}
            renderItem={(session) => <UpcomingRow key={session.date} session={session} />}
            itemList="cards"
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-h2 text-foreground">Deník</h2>
        {past.length === 0 ? (
          <EmptyState>Zatím žádný odcvičený trénink.</EmptyState>
        ) : (
          <ShowMoreList
            history
            items={past}
            renderItem={(session) => (
              <DiaryRow
                key={session.date}
                session={session}
                log={logByDate[session.date]}
                progress={progressByDate[session.date]}
                clientNotes={clientNotes}
              />
            )}
          />
        )}
      </section>
    </div>
  );
}
