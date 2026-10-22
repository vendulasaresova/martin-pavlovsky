"use client";

import { useState } from "react";
import { ChevronDownIcon, Dumbbell } from "lucide-react";

import { DayDetailSheet, TIME_OF_DAY_LABEL } from "@/components/client/training-week-strip";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatCzechDate, todayDateString } from "@/lib/date";
import type { TrainingLogExercise, TrainingScheduleEntry } from "@/lib/db/queries/training";
import { cn } from "@/lib/utils";

// Same "show a few, rest behind a collapsible" pattern as the admin
// client page's own Budoucí/Absolvované tréninky sections, and as
// /client/mereni's measurement history — one convention for "there might
// be a long list here" across the app.
const VISIBLE_ENTRY_LIMIT = 3;

function ScheduleEntryRow({
  entry,
  faded,
  onOpen,
}: {
  entry: TrainingScheduleEntry;
  faded: boolean;
  onOpen: (date: string) => void;
}) {
  return (
    <button type="button" className="w-full text-left" onClick={() => onOpen(entry.date)}>
      <Card interactive className={cn(faded && "opacity-60")}>
        <CardContent className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <Dumbbell className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex shrink-0 flex-col">
            <span className="text-sm font-medium text-foreground">
              {formatCzechDate(entry.date)}
            </span>
            {entry.timeOfDay && (
              <span className="text-xs text-muted-foreground">
                {TIME_OF_DAY_LABEL[entry.timeOfDay]}
              </span>
            )}
          </div>
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {entry.trainingPlanId
              ? entry.planFocus ?? entry.planTitle
              : (entry.note ?? "Bez plánu")}
          </span>
        </CardContent>
      </Card>
    </button>
  );
}

function EntryListSection({
  title,
  emptyLabel,
  moreLabel,
  entries,
  faded,
  onOpen,
}: {
  title: string;
  emptyLabel: string;
  moreLabel: string;
  entries: TrainingScheduleEntry[];
  faded: boolean;
  onOpen: (date: string) => void;
}) {
  const visible = entries.slice(0, VISIBLE_ENTRY_LIMIT);
  const rest = entries.slice(VISIBLE_ENTRY_LIMIT);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {visible.map((entry) => (
            <ScheduleEntryRow key={entry.date} entry={entry} faded={faded} onOpen={onOpen} />
          ))}
          {rest.length > 0 && (
            // Panel before Trigger (not the usual order) — Collapsible's
            // trigger/panel talk to each other through context, not DOM
            // adjacency or aria-controls, so this is safe. It means the
            // revealed rows land right under the visible ones, with the
            // toggle pinned below everything instead of sitting in the
            // middle of one continuous-looking list once it's expanded.
            <Collapsible className="flex flex-col gap-2">
              <CollapsiblePanel>
                <div className="flex flex-col gap-2">
                  {rest.map((entry) => (
                    <ScheduleEntryRow key={entry.date} entry={entry} faded={faded} onOpen={onOpen} />
                  ))}
                </div>
              </CollapsiblePanel>
              <CollapsibleTrigger className="group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                {moreLabel} ({rest.length})
                <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
              </CollapsibleTrigger>
            </Collapsible>
          )}
        </div>
      )}
    </div>
  );
}

// Splits every scheduled training day into "Naplánované" (today included)
// and "Absolvované" (before today), newest-first for the past list — same
// split the admin client page already does for the same data (see
// ClientTrainingScheduleSections), just read-only here: a row opens the
// same day sheet the calendar strip above uses, instead of an edit dialog.
export function ClientTrainingScheduleSections({
  entries,
  logByDate,
}: {
  entries: TrainingScheduleEntry[];
  logByDate?: Record<string, TrainingLogExercise[]>;
}) {
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const today = todayDateString();
  const upcoming = entries.filter((entry) => entry.date >= today);
  const past = entries
    .filter((entry) => entry.date < today)
    .slice()
    .reverse();

  return (
    <div className="flex flex-col gap-6">
      <EntryListSection
        title="Naplánované tréninky"
        emptyLabel="Nic naplánováno."
        moreLabel="Více naplánovaných tréninků"
        entries={upcoming}
        faded={false}
        onOpen={setActiveDate}
      />

      <EntryListSection
        title="Absolvované tréninky"
        emptyLabel="Zatím žádný absolvovaný trénink."
        moreLabel="Více absolvovaných tréninků"
        entries={past}
        faded={true}
        onOpen={setActiveDate}
      />

      <DayDetailSheet
        date={activeDate}
        entry={activeDate ? entries.find((entry) => entry.date === activeDate) : undefined}
        log={activeDate ? logByDate?.[activeDate] : undefined}
        onOpenChange={(open) => {
          if (!open) setActiveDate(null);
        }}
      />
    </div>
  );
}
