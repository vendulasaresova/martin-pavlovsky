"use client";

import { ChevronDownIcon, Dumbbell } from "lucide-react";

import { ScheduleDialog, TIME_OF_DAY_LABEL } from "@/components/admin/weekly-schedule-editor";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { TrainingPlanSummary, TrainingScheduleEntry } from "@/lib/db/queries/training";
import { formatCzechDate, todayDateString } from "@/lib/date";
import { cn } from "@/lib/utils";

// One row per naplánovaný den — reuses the exact same single-day
// ScheduleDialog the weekly grid opens on a cell click (see
// weekly-schedule-editor.tsx), just for a date that isn't necessarily in
// the current week: `days`/`preselected` only ever need this one date.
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
  return (
    <ScheduleDialog
      clientId={clientId}
      days={[entry.date]}
      plans={plans}
      entries={new Map([[entry.date, entry]])}
      preselected={[entry.date]}
      trigger={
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
      }
    />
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
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">Budoucí tréninky</h3>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nic naplánováno.</p>
        ) : (
          upcoming.map((entry) => (
            <ScheduleEntryRow
              key={entry.date}
              clientId={clientId}
              entry={entry}
              plans={plans}
              faded={false}
            />
          ))
        )}
      </div>

      <Collapsible className="flex flex-col gap-2">
        <CollapsibleTrigger className="group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
          Absolvované tréninky ({past.length})
          <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <div className="flex flex-col gap-2">
            {past.length === 0 ? (
              <p className="text-sm text-muted-foreground">Zatím žádný absolvovaný trénink.</p>
            ) : (
              past.map((entry) => (
                <ScheduleEntryRow
                  key={entry.date}
                  clientId={clientId}
                  entry={entry}
                  plans={plans}
                  faded
                />
              ))
            )}
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  );
}
