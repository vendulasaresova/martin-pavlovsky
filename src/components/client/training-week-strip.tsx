"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { updateMyTrainingScheduleNote } from "@/app/client/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useMediaQuery } from "@/hooks/use-media-query";
import { formatCzechDate, formatCzechWeekdayShort, shiftDateString } from "@/lib/date";
import type { TrainingLogExercise, TrainingScheduleEntry } from "@/lib/db/queries/training";
import { cn } from "@/lib/utils";

export const TIME_OF_DAY_LABEL: Record<string, string> = {
  rano: "Ráno",
  odpoledne: "Odpoledne",
  vecer: "Večer",
};

// Exported so the client's "Naplánované"/"Absolvované tréninky" list
// sections (see training-schedule-sections.tsx) can open the exact same
// day-detail/note sheet a row's own date is clicked, instead of only ever
// being reachable from the calendar grid below.
function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 2 });
}

// The training diary for one past day: each exercise with what was
// actually lifted per série (the trainer logs it in the admin). Working
// sets are numbered among themselves, warm-ups marked "W".
function TrainingLog({ log }: { log: TrainingLogExercise[] }) {
  const logged = log.some((exercise) =>
    exercise.sets.some((set) => set.actualWeightKg !== null || set.actualReps !== null)
  );
  if (!logged) {
    return (
      <p className="text-sm text-muted-foreground">
        Odcvičené série k tomuto tréninku zatím nejsou zapsané.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {log.map((exercise, i) => {
        let workingNumber = 0;
        return (
          <div key={`${exercise.name}-${i}`} className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">{exercise.name}</span>
            <ul className="flex flex-col gap-1 text-sm">
              {exercise.sets.map((set, j) => {
                const label = set.isWarmup ? "W" : `${++workingNumber}.`;
                const weight =
                  set.actualWeightKg !== null ? `${formatWeight(set.actualWeightKg)} kg` : null;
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
                    </span>
                    {set.actualNote && (
                      <span className="text-xs text-muted-foreground italic">{set.actualNote}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// `log` (osobní tréninky only, past days) adds the training diary: what was
// actually lifted that day. Upcoming days only ever show the focus.
export function DayDetailSheet({
  date,
  entry,
  log,
  onOpenChange,
}: {
  date: string | null;
  entry: TrainingScheduleEntry | undefined;
  log?: TrainingLogExercise[];
  onOpenChange: (open: boolean) => void;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const action = date ? updateMyTrainingScheduleNote.bind(null, date) : null;

  return (
    <Sheet open={date !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className="w-full gap-0 p-0"
      >
        <SheetTitle className="sr-only">{date ? formatCzechDate(date) : "Den"}</SheetTitle>
        {date && action && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 flex-col gap-2 border-b py-4 pr-12 pl-6">
              <Eyebrow>Trénink</Eyebrow>
              <h1 className="text-lg font-medium tracking-tight text-foreground">
                {formatCzechDate(date)}
              </h1>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="flex flex-col gap-4">
                {entry?.trainingPlanId ? (
                  <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2">
                    <span className="text-sm font-medium text-foreground">
                      {entry.planFocus ?? entry.planTitle}
                    </span>
                    {entry.timeOfDay && (
                      <Badge variant="outline">{TIME_OF_DAY_LABEL[entry.timeOfDay]}</Badge>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Trenér pro tento den zatím nic nenaplánoval.
                  </p>
                )}

                {log && (
                  <div className="flex flex-col gap-3 border-b pb-4">
                    <span className="text-sm font-medium text-foreground">Odcvičeno</span>
                    <TrainingLog log={log} />
                  </div>
                )}

                <form
                  key={date}
                  action={action}
                  className="flex flex-col gap-3"
                >
                  <label
                    htmlFor="schedule-note"
                    className="text-sm font-medium text-foreground"
                  >
                    Co jsi dělal/a
                  </label>
                  <Textarea
                    id="schedule-note"
                    name="note"
                    rows={4}
                    defaultValue={entry?.note ?? ""}
                    placeholder="Zapiš si, co ses dnes věnoval/a…"
                  />
                  <Button type="submit" size="xl" className="w-fit">
                    Uložit
                  </Button>
                </form>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function TrainingWeekStrip({
  basePath,
  monday,
  days,
  entries,
  logByDate,
}: {
  basePath: string;
  monday: string;
  days: string[];
  entries: Map<string, TrainingScheduleEntry>;
  logByDate?: Record<string, TrainingLogExercise[]>;
}) {
  const [activeDate, setActiveDate] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`${basePath}?week=${shiftDateString(monday, -7)}`}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
        </Link>
        <span className="text-sm font-medium tracking-tight text-foreground">
          {formatCzechWeekdayShort(days[0])} {days[0].slice(-2)} –{" "}
          {formatCzechWeekdayShort(days[6])} {days[6].slice(-2)}
        </span>
        <Link
          href={`${basePath}?week=${shiftDateString(monday, 7)}`}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronRight className="size-4" />
        </Link>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((date) => {
          const entry = entries.get(date);
          const isToday = date === new Date().toLocaleDateString("en-CA");
          return (
            <button
              key={date}
              type="button"
              onClick={() => setActiveDate(date)}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-card p-2 text-center ring-1 ring-foreground/10 transition-colors hover:ring-foreground/20 sm:p-3",
                isToday && "ring-2 ring-foreground/40"
              )}
            >
              <span className="text-[10px] text-muted-foreground uppercase">
                {formatCzechWeekdayShort(date)}
              </span>
              <span className="text-sm font-medium text-foreground">{date.slice(-2)}</span>
              {entry?.trainingPlanId ? (
                <Badge variant="outline" className="w-full justify-center truncate px-1">
                  {entry.planFocus ?? entry.planTitle}
                </Badge>
              ) : (
                <span className="text-[10px] text-muted-foreground/60">—</span>
              )}
              {entry?.note && (
                <span className="size-1.5 rounded-full bg-wine" title="Máš tu poznámku" />
              )}
            </button>
          );
        })}
      </div>

      <DayDetailSheet
        date={activeDate}
        entry={activeDate ? entries.get(activeDate) : undefined}
        log={activeDate ? logByDate?.[activeDate] : undefined}
        onOpenChange={(open) => {
          if (!open) setActiveDate(null);
        }}
      />
    </div>
  );
}
