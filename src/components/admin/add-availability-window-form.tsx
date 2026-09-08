"use client";

import { useState } from "react";

import { addAvailabilityWindow } from "@/app/admin/actions";
import { DatePickerField } from "@/components/date-picker-field";
import { FormSelect } from "@/components/admin/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type { BookingCategory } from "@/lib/db/queries/availability";

const WEEKDAYS = [
  { value: 1, label: "Pondělí" },
  { value: 2, label: "Úterý" },
  { value: 3, label: "Středa" },
  { value: 4, label: "Čtvrtek" },
  { value: 5, label: "Pátek" },
  { value: 6, label: "Sobota" },
  { value: 0, label: "Neděle" },
];

// "day" = every day; "1"–"4" = every N weeks on the picked weekday — kept
// in sync with FREQUENCY_VALUES in src/app/admin/actions.ts.
const FREQUENCY_OPTIONS = [
  { value: "1", label: "Každý týden" },
  { value: "2", label: "Každé 2 týdny" },
  { value: "3", label: "Každé 3 týdny" },
  { value: "4", label: "Každé 4 týdny" },
  { value: "day", label: "Denně" },
];

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  BookingCategory,
  string,
][];

export function AddAvailabilityWindowForm() {
  const [repeats, setRepeats] = useState(false);
  // Drives whether the weekday picker shows — a daily block applies to
  // every weekday, so picking one wouldn't mean anything. Only reachable
  // once "Opakovat" is checked; unticking it resets this back to "1".
  const [frequency, setFrequency] = useState("1");

  return (
    <form action={addAvailabilityWindow} className="flex flex-col gap-2">
      {frequency !== "day" && (
        <FormSelect
          name="weekday"
          placeholder="Vyberte den"
          className="w-full"
          options={WEEKDAYS.map((day) => ({
            value: String(day.value),
            label: day.label,
          }))}
        />
      )}
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">Od</Label>
          <TimePickerField name="startTime" />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs">Do</Label>
          <TimePickerField name="endTime" />
        </div>
      </div>

      <label className="flex items-center gap-1.5 text-xs">
        <Checkbox
          name="repeats"
          checked={repeats}
          onCheckedChange={(checked) => {
            setRepeats(checked);
            if (!checked) setFrequency("1");
          }}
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
              onValueChange={(value) => setFrequency(value ?? "1")}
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
        <div className="flex flex-wrap gap-3">
          {CATEGORY_OPTIONS.map(([value, label]) => (
            <label key={value} className="flex items-center gap-1.5 text-xs">
              <Checkbox name="categories" value={value} defaultChecked />
              {label}
            </label>
          ))}
        </div>
      </div>
      <Button type="submit" size="sm" variant="outline">
        + Přidat blok
      </Button>
    </form>
  );
}
