"use client";

import { useState } from "react";

import { addAvailabilityWindow, createEvent } from "@/app/admin/actions";
import { ClientCategoryFields } from "@/components/admin/client-category-fields";
import { FormSelect } from "@/design-system/molecules/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { Checkbox } from "@/design-system/atoms/checkbox";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle } from "@/design-system/organisms/sheet";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type { BookingCategory } from "@/lib/db/queries/availability";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { Field, Fieldset } from "@/design-system/molecules/field";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";
import { SubmitButton } from "@/design-system/atoms/submit-button";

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
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Nová událost</SheetTitle>
          <ToggleGroup
            variant="segmented"
            aria-label="Typ události"
            value={mode}
            onValueChange={(next) => setMode(next as Mode)}
            className="w-full"
          >
            <ToggleGroupItem value="client" className="flex-1">
              Klient
            </ToggleGroupItem>
            <ToggleGroupItem value="block" className="flex-1">
              Volný blok
            </ToggleGroupItem>
          </ToggleGroup>
        </SheetHeader>
        {mode === "client" ? (
          // createEvent always ends in a redirect back to /admin/calendar?start=…,
          // which remounts the page and this dialog with it — no manual close needed.
          <SheetForm
            key={`${initialDate}-${initialStartTime}-client`}
            action={createEvent}>
            <SheetBody className="flex flex-col gap-4">
            <input type="hidden" name="start" value={windowStart} />
            <Field label="Datum">
              <DatePickerField name="date" defaultValue={initialDate} />
            </Field>
            <ClientCategoryFields assignments={assignments} />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Field label="Od" className="flex-1">
                <TimePickerField name="startTime" defaultValue={initialStartTime} />
              </Field>
              <Field label="Do" className="flex-1">
                <TimePickerField name="endTime" defaultValue={initialEndTime} />
              </Field>
            </div>
            </SheetBody>
            <SheetFooter>
              <SubmitButton size="sm" loadingText="Přidávám…">Přidat</SubmitButton>
            </SheetFooter>
          </SheetForm>
        ) : (
          // A "volný blok" is a Dostupnost entry (availability_windows), the
          // same thing the admin/calendar Dostupnost panel manages — this is
          // just a second, date-first way to create one, so a dragged slot
          // becomes publicly bookable instead of an actual booked session.
          // addAvailabilityWindow doesn't redirect (unlike createEvent), so
          // this closes the dialog manually on success.
          <SheetForm
            key={`${initialDate}-${initialStartTime}-block`}
            action={async (formData) => {
              await addAvailabilityWindow(formData);
              onOpenChange(false);
            }}>
            <SheetBody className="flex flex-col gap-4">
            <Field label="Datum">
              <DatePickerField name="date" defaultValue={initialDate} />
            </Field>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Field label="Od" className="flex-1">
                <TimePickerField name="startTime" defaultValue={initialStartTime} />
              </Field>
              <Field label="Do" className="flex-1">
                <TimePickerField name="endTime" defaultValue={initialEndTime} />
              </Field>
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
                <Field label="Jak často" size="sm">
                  <FormSelect
                    name="frequency"
                    placeholder="Vyber četnost"
                    className="w-full"
                    defaultValue="1"
                    options={FREQUENCY_OPTIONS}
                  />
                </Field>
                <Field label="Do kdy (nepovinné)" size="sm">
                  <DatePickerField name="endDate" />
                </Field>
              </div>
            )}

            <Fieldset legend="Platí na" size="sm" className="gap-1.5">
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
            </Fieldset>

            </SheetBody>
            <SheetFooter>
              <SubmitButton size="sm" loadingText="Přidávám…">Přidat</SubmitButton>
            </SheetFooter>
          </SheetForm>
        )}
      </SheetContent>
    </Sheet>
  );
}
