"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  clearTrainingScheduleEntry,
  upsertTrainingScheduleEntries,
} from "@/app/admin/clients/actions";
import { FormSelect } from "@/components/admin/form-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCzechWeekdayShort, shiftDateString } from "@/lib/date";
import type { TrainingPlanSummary, TrainingScheduleEntry } from "@/lib/db/queries/training";
import { cn } from "@/lib/utils";

const TIME_OF_DAY_OPTIONS = [
  { value: "rano", label: "Ráno" },
  { value: "odpoledne", label: "Odpoledne" },
  { value: "vecer", label: "Večer" },
];

export const TIME_OF_DAY_LABEL: Record<string, string> = {
  rano: "Ráno",
  odpoledne: "Odpoledne",
  vecer: "Večer",
};

function ClearDayButton({
  clientId,
  date,
  onCleared,
}: {
  clientId: string;
  date: string;
  onCleared: () => void;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await clearTrainingScheduleEntry(clientId, date);
          onCleared();
        });
      }}
    >
      {pending ? "Mažu…" : "Zrušit plán dne"}
    </Button>
  );
}

// One dialog covers both "plan this single day" (day-cell click, that day's
// checkbox pre-checked) and "plan several days at once" (the "Naplánovat
// týden" button, nothing pre-checked) — same form, same action, the only
// difference is which date checkboxes start ticked. Solves the "not one at
// a time" requirement without a separate bulk-only UI.
// Exported so ClientTrainingScheduleSections can reuse the exact same
// single-day edit dialog for a date outside the current week (pass
// days={[date]} — it doesn't have to be the whole week's array).
export function ScheduleDialog({
  clientId,
  days,
  plans,
  entries,
  preselected,
  trigger,
}: {
  clientId: string;
  days: string[];
  plans: TrainingPlanSummary[];
  entries: Map<string, TrainingScheduleEntry>;
  preselected: string[];
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const action = upsertTrainingScheduleEntries.bind(null, clientId);
  const single = preselected.length === 1 ? entries.get(preselected[0]) : undefined;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Naplánovat trénink</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label>Dny</Label>
            <div className="flex flex-wrap gap-1.5">
              {days.map((date) => (
                <label
                  key={date}
                  className="flex cursor-pointer items-center gap-1 rounded-full border border-input px-3 py-1.5 text-sm transition-colors has-[:checked]:border-foreground has-[:checked]:bg-foreground has-[:checked]:text-background"
                >
                  <input
                    type="checkbox"
                    name="dates"
                    value={date}
                    defaultChecked={preselected.includes(date)}
                    className="sr-only"
                  />
                  {formatCzechWeekdayShort(date)} {date.slice(-2)}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Plán</Label>
            <FormSelect
              name="trainingPlanId"
              placeholder="Bez konkrétního plánu"
              className="w-full"
              defaultValue={single?.trainingPlanId ?? undefined}
              options={plans.map((plan) => ({
                value: plan.id,
                label: plan.focus ? `${plan.title} — ${plan.focus}` : plan.title,
              }))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Denní doba</Label>
            <FormSelect
              name="timeOfDay"
              placeholder="Nevybráno"
              className="w-full"
              defaultValue={single?.timeOfDay ?? undefined}
              options={TIME_OF_DAY_OPTIONS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Poznámka pro klienta (nepovinné)</Label>
            <Textarea name="note" rows={2} placeholder="Necháš prázdné = poznámka klienta zůstane beze změny" />
          </div>

          <DialogFooter className="sm:justify-between">
            {single?.trainingPlanId && (
              <ClearDayButton
                clientId={clientId}
                date={preselected[0]}
                onCleared={() => setOpen(false)}
              />
            )}
            <Button type="submit" size="sm" className="ml-auto">
              Uložit
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function WeeklyScheduleEditor({
  clientId,
  monday,
  days,
  plans,
  entries,
}: {
  clientId: string;
  monday: string;
  days: string[];
  plans: TrainingPlanSummary[];
  entries: Map<string, TrainingScheduleEntry>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            nativeButton={false}
            render={
              <Link
                href={`/admin/clients/${clientId}?tab=trenink&week=${shiftDateString(monday, -7)}`}
              />
            }
          >
            <ChevronLeft />
          </Button>
          <span className="text-sm font-medium tracking-tight">
            {formatCzechWeekdayShort(days[0])} {days[0].slice(-2)} –{" "}
            {formatCzechWeekdayShort(days[6])} {days[6].slice(-2)}
          </span>
          <Button
            size="icon-sm"
            variant="ghost"
            nativeButton={false}
            render={
              <Link
                href={`/admin/clients/${clientId}?tab=trenink&week=${shiftDateString(monday, 7)}`}
              />
            }
          >
            <ChevronRight />
          </Button>
        </div>
        <ScheduleDialog
          clientId={clientId}
          days={days}
          plans={plans}
          entries={entries}
          preselected={[]}
          trigger={
            <Button size="sm" variant="outline">
              Naplánovat týden
            </Button>
          }
        />
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((date) => {
          const entry = entries.get(date);
          return (
            <ScheduleDialog
              key={date}
              clientId={clientId}
              days={days}
              plans={plans}
              entries={entries}
              preselected={[date]}
              trigger={
                <button
                  type="button"
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl bg-card p-2 text-center ring-1 ring-foreground/10 transition-colors hover:ring-foreground/20 sm:p-3"
                  )}
                >
                  <span className="text-[10px] text-muted-foreground uppercase">
                    {formatCzechWeekdayShort(date)}
                  </span>
                  <span className="text-sm font-medium">{date.slice(-2)}</span>
                  {entry?.trainingPlanId ? (
                    <Badge variant="outline" className="w-full justify-center truncate px-1">
                      {entry.planFocus ?? entry.planTitle}
                    </Badge>
                  ) : (
                    <span className="text-[10px] text-muted-foreground/60">—</span>
                  )}
                  {entry?.timeOfDay && (
                    <span className="text-[10px] text-muted-foreground">
                      {TIME_OF_DAY_LABEL[entry.timeOfDay]}
                    </span>
                  )}
                  {entry?.note && (
                    <span className="size-1.5 rounded-full bg-wine" title="Klient napsal poznámku" />
                  )}
                </button>
              }
            />
          );
        })}
      </div>
    </div>
  );
}
