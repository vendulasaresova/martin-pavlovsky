"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  clearTrainingScheduleEntry,
  scheduleTrainingRecurrence,
  updateScheduledDayNote,
} from "@/app/admin/clients/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { FormSelect } from "@/components/admin/form-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

export const TIME_OF_DAY_LABEL: Record<string, string> = {
  rano: "Ráno",
  odpoledne: "Odpoledne",
  vecer: "Večer",
};

// "day" = every day; "1"–"4" = every N weeks — same values as
// addAvailabilityWindow's own FREQUENCY_OPTIONS (add-event-dialog.tsx), so
// "Opakuje se" behaves identically wherever it shows up.
const FREQUENCY_OPTIONS = [
  { value: "1", label: "Každý týden" },
  { value: "2", label: "Každé 2 týdny" },
  { value: "3", label: "Každé 3 týdny" },
  { value: "4", label: "Každé 4 týdny" },
  { value: "day", label: "Denně" },
];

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

// The create flow: pick a rutina, a first date, and optionally how often
// (a bounded range — this always materializes one independent plan copy
// per day, see scheduleTrainingRecurrence, so unlike Dostupnost it can't
// repeat forever). Used for both the header "Naplánovat trénink" button
// and clicking an empty day cell (defaultDate = that day).
export function ScheduleTrainingDialog({
  clientId,
  plans,
  defaultDate,
  trigger,
}: {
  clientId: string;
  plans: TrainingPlanSummary[];
  defaultDate: string;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [repeats, setRepeats] = useState(false);
  const action = scheduleTrainingRecurrence.bind(null, clientId);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setRepeats(false);
      }}
    >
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
            <Label>Rutina</Label>
            <FormSelect
              name="trainingPlanId"
              placeholder="Vyber rutinu"
              className="w-full"
              options={plans.map((plan) => ({
                value: plan.id,
                label: plan.focus ? `${plan.title} — ${plan.focus}` : plan.title,
              }))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Datum prvního tréninku</Label>
            <DatePickerField name="startDate" defaultValue={defaultDate} />
          </div>

          <label className="flex items-center gap-1.5 text-xs">
            <Checkbox
              name="repeats"
              checked={repeats}
              onCheckedChange={setRepeats}
            />
            Opakuje se
          </label>
          {repeats && (
            <div className="flex flex-col gap-2 border-l-2 border-border pl-3">
              <div className="flex flex-col gap-1">
                <Label className="text-xs">Jak často</Label>
                <FormSelect
                  name="frequency"
                  placeholder="Vyberte četnost"
                  className="w-full"
                  defaultValue="1"
                  options={FREQUENCY_OPTIONS}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs">Do kdy</Label>
                <DatePickerField name="endDate" />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label>Poznámka pro klienta (nepovinné)</Label>
            <Textarea name="note" rows={2} placeholder="Necháš prázdné = poznámka klienta zůstane beze změny" />
          </div>

          <DialogFooter>
            <Button type="submit" size="sm">Uložit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// A day that already has a naplánovaný trénink — the rutina it came from
// stays read-only here (it's baked into that day's own plan copy the
// moment it was generated); "Otevřít trénink" is where cvik-by-cvik
// overrides for just this one day happen (the existing training-plan
// editor, unchanged), same as every other trénink.
export function EditScheduledDayDialog({
  clientId,
  entry,
  trigger,
}: {
  clientId: string;
  entry: TrainingScheduleEntry;
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const action = updateScheduledDayNote.bind(null, clientId, entry.date);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{formatCzechWeekdayShort(entry.date)} {entry.date.slice(-2)}</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData) => {
            await action(formData);
            setOpen(false);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label>Vychází z</Label>
            <p className="text-sm text-foreground">
              {entry.planFocus ? `${entry.planTitle} — ${entry.planFocus}` : entry.planTitle}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Poznámka pro klienta</Label>
            <Textarea name="note" rows={2} defaultValue={entry.note ?? ""} />
          </div>

          {entry.trainingPlanId && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-fit"
              nativeButton={false}
              render={
                <Link
                  href={`/admin/clients/${clientId}/training-plans/${entry.trainingPlanId}`}
                />
              }
            >
              Otevřít trénink
            </Button>
          )}

          <DialogFooter className="sm:justify-between">
            <ClearDayButton
              clientId={clientId}
              date={entry.date}
              onCleared={() => setOpen(false)}
            />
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
        <ScheduleTrainingDialog
          clientId={clientId}
          plans={plans}
          defaultDate={monday}
          trigger={
            <Button size="sm" variant="outline">
              Naplánovat trénink
            </Button>
          }
        />
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((date) => {
          const entry = entries.get(date);
          const cell = (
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
          );

          return entry?.trainingPlanId ? (
            <EditScheduledDayDialog
              key={date}
              clientId={clientId}
              entry={entry}
              trigger={cell}
            />
          ) : (
            <ScheduleTrainingDialog
              key={date}
              clientId={clientId}
              plans={plans}
              defaultDate={date}
              trigger={cell}
            />
          );
        })}
      </div>
    </div>
  );
}
