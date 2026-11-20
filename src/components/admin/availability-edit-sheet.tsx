"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { useState } from "react";

import { deleteAvailabilityWindow, updateAvailabilityWindow } from "@/app/admin/actions";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { Button } from "@/design-system/atoms/button";
import { Checkbox } from "@/design-system/atoms/checkbox";
import { SubmitButton } from "@/design-system/atoms/submit-button";
import { Alert } from "@/design-system/molecules/alert";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { Field, Fieldset } from "@/design-system/molecules/field";
import { FormSelect } from "@/design-system/molecules/form-select";
import { ToggleGroup, ToggleGroupItem } from "@/design-system/molecules/toggle-group";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
} from "@/design-system/organisms/sheet";
import {
  AVAILABILITY_SCOPE_LABELS,
  isRepeating,
  type AvailabilityScope,
} from "@/lib/availability-edit";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type { BookingCategory, getAvailabilityWindows } from "@/lib/db/queries/availability";
import { SERVICE_ICONS } from "@/lib/service-icons";

type Window = Awaited<ReturnType<typeof getAvailabilityWindows>>[number];

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [BookingCategory, string][];

// Kept in sync with FREQUENCY_VALUES in app/admin/actions.ts (and the add
// form in add-event-dialog.tsx).
const FREQUENCY_OPTIONS = [
  { value: "1", label: "Každý týden" },
  { value: "2", label: "Každé 2 týdny" },
  { value: "3", label: "Každé 3 týdny" },
  { value: "4", label: "Každé 4 týdny" },
  { value: "day", label: "Denně" },
];

const SCOPES: AvailabilityScope[] = ["single", "following", "all"];

function frequencyOf(w: Window) {
  return w.recurrenceUnit === "day" ? "day" : String(w.intervalWeeks);
}

function frequencyLabel(w: Window) {
  return FREQUENCY_OPTIONS.find((o) => o.value === frequencyOf(w))?.label.toLowerCase() ?? "";
}

function formatDay(date: string) {
  return format(new Date(`${date}T00:00:00`), "EEEE d. M.", { locale: cs });
}

// Editing (and deleting) one Dostupnost block. Opened from the calendar
// grid with the clicked day (`date`), where a repeating block asks what
// the change is for („jen tento den“ / „tento a další“ / „všechny“), or
// from the Dostupnost list without a day, where it edits the whole series.
// The splitting itself lives in lib/availability-edit.ts.
export function AvailabilityEditSheet({
  window: w,
  date,
  onOpenChange,
}: {
  window: Window | null;
  date: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={w !== null} onOpenChange={onOpenChange}>
      <SheetContent>
        {w && (
          <EditForm
            key={`${w.id}-${date}`}
            w={w}
            date={date}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function EditForm({ w, date, onDone }: { w: Window; date: string | null; onDone: () => void }) {
  const repeating = isRepeating(w);
  // Without a clicked day only the whole series can be meant.
  const canPickScope = repeating && date !== null;
  const [scope, setScope] = useState<AvailabilityScope>(canPickScope ? "single" : "all");
  const [error, setError] = useState<string | null>(null);

  const time = `${w.startTime.slice(0, 5)}–${w.endTime.slice(0, 5)}`;
  const description = !repeating
    ? `${formatDay(w.startDate)} · ${time} · jednorázově`
    : date
      ? `${formatDay(date)} · ${time} · ${frequencyLabel(w)}`
      : `${time} · ${frequencyLabel(w)}`;

  // The repeat settings belong to a change that keeps repeating.
  const showRepeat = repeating && scope !== "single";

  const deleteTitle = !repeating
    ? "Smazat tento blok?"
    : scope === "single" && date
      ? `Smazat jen ${format(new Date(`${date}T00:00:00`), "d. M.", { locale: cs })}?`
      : scope === "following"
        ? "Smazat tento a všechny další?"
        : "Smazat celé opakování?";

  return (
    <SheetForm
      action={async (formData) => {
        setError(null);
        const result = await updateAvailabilityWindow(w.id, date, formData);
        if (result.error) setError(result.error);
        else onDone();
      }}
    >
      <SheetHeader>
        <SheetTitle>Upravit dostupnost</SheetTitle>
        <SheetDescription className="first-letter:uppercase">{description}</SheetDescription>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-4">
        <input type="hidden" name="scope" value={scope} />

        {canPickScope ? (
          <Fieldset legend="Změna platí pro" size="sm" className="gap-1.5">
            <ToggleGroup
              variant="segmented"
              aria-label="Změna platí pro"
              value={scope}
              onValueChange={(next) => next && setScope(next as AvailabilityScope)}
              className="w-full"
            >
              {SCOPES.map((value) => (
                <ToggleGroupItem key={value} value={value} className="flex-1 px-1 text-xs whitespace-nowrap sm:text-sm">
                  {AVAILABILITY_SCOPE_LABELS[value]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Fieldset>
        ) : (
          repeating && (
            <p className="text-xs text-muted-foreground">
              Změna platí pro celé opakování. Jeden konkrétní den upravíš kliknutím na blok
              přímo v kalendáři.
            </p>
          )
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Field label="Od" className="flex-1">
            <TimePickerField name="startTime" defaultValue={w.startTime.slice(0, 5)} />
          </Field>
          <Field label="Do" className="flex-1">
            <TimePickerField name="endTime" defaultValue={w.endTime.slice(0, 5)} />
          </Field>
        </div>

        {showRepeat && (
          <div className="flex flex-col gap-2 border-l-2 border-border pl-3">
            <Field label="Jak často" size="sm">
              <FormSelect
                name="frequency"
                placeholder="Vyber četnost"
                className="w-full"
                defaultValue={frequencyOf(w)}
                options={FREQUENCY_OPTIONS}
              />
            </Field>
            <Field label="Do kdy (nepovinné)" size="sm">
              <DatePickerField name="endDate" defaultValue={w.endDate ?? undefined} />
            </Field>
          </div>
        )}

        <Fieldset legend="Platí na" size="sm" className="gap-1.5">
          <div className="flex flex-wrap gap-3">
            {CATEGORY_OPTIONS.map(([value, label]) => {
              const Icon = SERVICE_ICONS[value];
              return (
                <label key={value} className="flex items-center gap-1.5 text-xs">
                  <Checkbox
                    name="categories"
                    value={value}
                    defaultChecked={w.categories.includes(value)}
                  />
                  <Icon className="size-3.5" strokeWidth={1.75} />
                  {label}
                </label>
              );
            })}
          </div>
        </Fieldset>

        {error && <Alert>{error}</Alert>}
      </SheetBody>
      <SheetFooter className="sm:justify-between">
        <ConfirmDialog
          trigger={<Button type="button" variant="outline" size="sm" />}
          title={deleteTitle}
          description="Rezervace, které už v tom čase jsou, zůstanou. Jen na tyto termíny už nepůjde nic nového zarezervovat."
          confirmLabel="Smazat"
          onConfirm={async () => {
            setError(null);
            const result = await deleteAvailabilityWindow(w.id, scope, date);
            if (result.error) setError(result.error);
            else onDone();
          }}
        >
          Smazat
        </ConfirmDialog>
        <SubmitButton size="sm" loadingText="Ukládám…">
          Uložit
        </SubmitButton>
      </SheetFooter>
    </SheetForm>
  );
}
