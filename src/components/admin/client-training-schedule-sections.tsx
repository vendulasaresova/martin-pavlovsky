"use client";

import { ChevronDownIcon, Dumbbell } from "lucide-react";

import {
  EditScheduledDayDialog,
  ScheduleTrainingDialog,
  TIME_OF_DAY_LABEL,
} from "@/components/admin/weekly-schedule-editor";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { TrainingPlanSummary, TrainingScheduleEntry } from "@/lib/db/queries/training";
import { formatCzechDate, todayDateString } from "@/lib/date";
import { cn } from "@/lib/utils";

// One row per naplánovaný den — reuses the same edit/create dialogs the
// weekly grid opens on a cell click (see weekly-schedule-editor.tsx), for a
// date that isn't necessarily in the current week.
function ScheduleEntryRow({
  clientId,
  entry,
  plans,
  faded,
}: {
  clientId: string;
  entry: TrainingScheduleEntry;
  plans: TrainingPlanSummary[];
  faded: boolean;
}) {
  const cell = (
    <button type="button" className="w-full text-left">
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
            {entry.planTitle
              ? entry.planFocus
                ? `${entry.planTitle} — ${entry.planFocus}`
                : entry.planTitle
              : (entry.note ?? "Bez plánu")}
          </span>
        </CardContent>
      </Card>
    </button>
  );

  return entry.trainingPlanId ? (
    <EditScheduledDayDialog clientId={clientId} entry={entry} trigger={cell} />
  ) : (
    <ScheduleTrainingDialog
      clientId={clientId}
      plans={plans}
      defaultDate={entry.date}
      trigger={cell}
    />
  );
}

// Only this many show up front — the rest sits behind "Více tréninků…" so
// a client with a long recurring schedule doesn't pile up dozens of rows
// on the client card. Same number for both directions.
const VISIBLE_ENTRY_LIMIT = 3;

function EntryListSection({
  title,
  emptyLabel,
  moreLabel,
  entries,
  clientId,
  plans,
  faded,
}: {
  title: string;
  emptyLabel: string;
  moreLabel: string;
  entries: TrainingScheduleEntry[];
  clientId: string;
  plans: TrainingPlanSummary[];
  faded: boolean;
}) {
  const visible = entries.slice(0, VISIBLE_ENTRY_LIMIT);
  const rest = entries.slice(VISIBLE_ENTRY_LIMIT);

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      ) : (
        <>
          {visible.map((entry) => (
            <ScheduleEntryRow
              key={entry.date}
              clientId={clientId}
              entry={entry}
              plans={plans}
              faded={faded}
            />
          ))}
          {rest.length > 0 && (
            <Collapsible className="flex flex-col gap-2">
              <CollapsibleTrigger className="group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                {moreLabel} ({rest.length})
                <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
              </CollapsibleTrigger>
              <CollapsiblePanel>
                <div className="flex flex-col gap-2">
                  {rest.map((entry) => (
                    <ScheduleEntryRow
                      key={entry.date}
                      clientId={clientId}
                      entry={entry}
                      plans={plans}
                      faded={faded}
                    />
                  ))}
                </div>
              </CollapsiblePanel>
            </Collapsible>
          )}
        </>
      )}
    </div>
  );
}

// Splits every scheduled training day into "Budoucí" (today included) and
// "Absolvované" (before today), newest-first for the past list — same
// upcoming/past split ClientMeetingsPanel does for setkání, just keyed off
// the plain date string instead of a startsAt/endsAt timestamp.
export function ClientTrainingScheduleSections({
  clientId,
  entries,
  plans,
}: {
  clientId: string;
  entries: TrainingScheduleEntry[];
  plans: TrainingPlanSummary[];
}) {
  const today = todayDateString();
  const upcoming = entries.filter((entry) => entry.date >= today);
  const past = entries.filter((entry) => entry.date < today).slice().reverse();

  return (
    <div className="flex flex-col gap-4">
      <EntryListSection
        title="Budoucí tréninky"
        emptyLabel="Nic naplánováno."
        moreLabel="Více tréninků v budoucnu"
        entries={upcoming}
        clientId={clientId}
        plans={plans}
        faded={false}
      />

      <EntryListSection
        title="Absolvované tréninky"
        emptyLabel="Zatím žádný absolvovaný trénink."
        moreLabel="Více tréninků v minulosti"
        entries={past}
        clientId={clientId}
        plans={plans}
        faded
      />
    </div>
  );
}
