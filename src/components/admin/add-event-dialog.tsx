"use client";

import { useState } from "react";

import { addAvailabilityWindow, createEvent } from "@/app/admin/actions";
import { ClientCategoryFields } from "@/components/admin/client-category-fields";
import { FormSelect } from "@/components/admin/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/components/date-picker-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type { BookingCategory } from "@/lib/db/queries/availability";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { cn } from "@/lib/utils";

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  BookingCategory,
  string,
][];

// "day" = every day; "1"–"4" = every N weeks — kept in sync with
// FREQUENCY_VALUES in src/app/admin/actions.ts.
const FREQUENCY_OPTIONS = [
  { value: "1", label: "Každý týden" },
  { value: "2", label: "Každé 2 týdny" },
  { value: "3", label: "Každé 3 týdny" },
  { value: "4", label: "Každé 4 týdny" },
  { value: "day", label: "Denně" },
];

export type AddEventMode = "client" | "block";
type Mode = AddEventMode;

function ModeTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex-1 rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

export function AddEventDialog({
  open,
  onOpenChange,
  windowStart,
  initialDate,
  initialStartTime,
  initialEndTime,
  initialMode = "client",
  assignments,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  windowStart: string;
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  initialMode?: Mode;
  assignments: {
    clientId: string;
    clientName: string;
    serviceCategory: string;
  }[];
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  // Only relevant to "block" mode's "Opakovat" toggle, self-contained since
  // (unlike the Dostupnost panel's own add-form) there's no weekday picker
  // here that would need to react to it — the date is already fixed by the
  // drag.
  const [repeats, setRepeats] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nová událost</DialogTitle>
        </DialogHeader>

        <div className="flex gap-1 rounded-lg bg-muted p-1">
          <ModeTab active={mode === "client"} onClick={() => setMode("client")}>
            Klient
          </ModeTab>
          <ModeTab active={mode === "block"} onClick={() => setMode("block")}>
            Volný blok
          </ModeTab>
        </div>

        {mode === "client" ? (
          // createEvent always ends in a redirect back to /admin/calendar?start=…,
          // which remounts the page and this dialog with it — no manual close needed.
          <form
            key={`${initialDate}-${initialStartTime}-client`}
            action={createEvent}
            className="flex flex-col gap-4"
          >
            <input type="hidden" name="start" value={windowStart} />
            <div className="flex flex-col gap-1.5">
              <Label>Datum</Label>
              <DatePickerField name="date" defaultValue={initialDate} />
            </div>
            <ClientCategoryFields assignments={assignments} />
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 flex-col gap-1.5">
                <Label>Od</Label>
                <TimePickerField name="startTime" defaultValue={initialStartTime} />
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <Label>Do</Label>
                <TimePickerField name="endTime" defaultValue={initialEndTime} />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" size="sm">Přidat</Button>
            </DialogFooter>
          </form>
        ) : (
          // A "volný blok" is a Dostupnost entry (availability_windows), the
          // same thing the admin/calendar Dostupnost panel manages — this is
          // just a second, date-first way to create one, so a dragged slot
          // becomes publicly bookable instead of an actual booked session.
          // addAvailabilityWindow doesn't redirect (unlike createEvent), so
          // this closes the dialog manually on success.
          <form
            key={`${initialDate}-${initialStartTime}-block`}
            action={async (formData) => {
              await addAvailabilityWindow(formData);
              onOpenChange(false);
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label>Datum</Label>
              <DatePickerField name="date" defaultValue={initialDate} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 flex-col gap-1.5">
                <Label>Od</Label>
                <TimePickerField name="startTime" defaultValue={initialStartTime} />
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <Label>Do</Label>
                <TimePickerField name="endTime" defaultValue={initialEndTime} />
              </div>
            </div>

            <label className="flex items-center gap-1.5 text-xs">
              <Checkbox
                name="repeats"
                checked={repeats}
                onCheckedChange={setRepeats}
              />
              Opakovat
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
                  <Label className="text-xs">Do kdy (nepovinné)</Label>
                  <DatePickerField name="endDate" />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Platí na</Label>
              <div className="flex gap-3">
                {CATEGORY_OPTIONS.map(([value, label]) => {
                  const Icon = SERVICE_ICONS[value];
                  return (
                    <label
                      key={value}
                      className="flex items-center gap-1.5 text-xs"
                    >
                      <Checkbox name="categories" value={value} defaultChecked />
                      <Icon className="size-3.5" strokeWidth={1.75} />
                      {label}
                    </label>
                  );
                })}
              </div>
            </div>

            <DialogFooter>
              <Button type="submit" size="sm">Přidat</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
