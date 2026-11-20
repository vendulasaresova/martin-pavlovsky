// Editing or deleting a Dostupnost block (availability_windows), including
// one day of a repeating one, the way calendars do it: „jen tento den“,
// „tento a další“, „všechny“.
//
// A repeating block is one row (start_date + every N weeks/days + optional
// end_date), and every place that reads availability (the public widget,
// the client zone, booking RPCs, vouchers) already understands exactly
// those columns. So instead of a separate exceptions table that all of
// them would have to learn, a change to part of a series splits the row:
// the part before keeps the old times (end_date = the day before), the
// changed part becomes its own row, and for „jen tento den“ the rest of
// the series continues as a third row from the next occurrence. The
// result is plain rows the existing matching handles as is.
//
// Pure functions, no I/O: the server actions in app/admin/actions.ts apply
// the plan (insert the new rows, then delete the old one).

import { dateKeyLocal, shiftDateString } from "@/lib/date";
import type { AvailabilityRecurrenceUnit, BookingCategory } from "@/lib/db/queries/availability";

export type AvailabilityScope = "single" | "following" | "all";

export const AVAILABILITY_SCOPE_LABELS: Record<AvailabilityScope, string> = {
  single: "Jen tento den",
  following: "Tento a další",
  all: "Všechny",
};

export type AvailabilityRow = {
  weekday: number;
  startTime: string;
  endTime: string;
  startDate: string;
  recurrenceUnit: AvailabilityRecurrenceUnit;
  intervalWeeks: number;
  endDate: string | null;
  categories: BookingCategory[];
};

// What the edit form sends. `frequency` / `endDate` only for changes that
// keep repeating („tento a další“, „všechny“); a single day ignores them.
export type AvailabilityChange = {
  startTime: string;
  endTime: string;
  categories: BookingCategory[];
  frequency?: "day" | "1" | "2" | "3" | "4";
  endDate?: string | null;
};

function weekdayOf(date: string) {
  return new Date(`${date}T00:00:00`).getDay();
}

// A block with end_date = start_date is a one-time block (see
// addAvailabilityWindow), not a series.
export function isRepeating(w: Pick<AvailabilityRow, "startDate" | "endDate">) {
  return !(w.endDate && w.endDate === w.startDate);
}

// Same date matching as get_public_available_slots (0045 migration) and the
// admin calendar grid.
export function appliesOnDate(w: AvailabilityRow, date: string) {
  if (date < w.startDate) return false;
  if (w.endDate && date > w.endDate) return false;
  if (w.recurrenceUnit === "day") return true;
  const diffDays = Math.round(
    (new Date(`${date}T00:00:00`).getTime() - new Date(`${w.startDate}T00:00:00`).getTime()) /
      86_400_000
  );
  return diffDays % (7 * w.intervalWeeks) === 0;
}

function stepDays(w: AvailabilityRow) {
  return w.recurrenceUnit === "day" ? 1 : 7 * w.intervalWeeks;
}

function withChange(base: AvailabilityRow, change: AvailabilityChange): AvailabilityRow {
  const row: AvailabilityRow = {
    ...base,
    startTime: change.startTime,
    endTime: change.endTime,
    categories: change.categories,
  };
  if (change.frequency) {
    row.recurrenceUnit = change.frequency === "day" ? "day" : "week";
    row.intervalWeeks = change.frequency === "day" ? 1 : Number(change.frequency);
  }
  if (change.endDate !== undefined) row.endDate = change.endDate;
  return row;
}

// The rows that replace `w` (which is always deleted). `change` null =
// delete. `date` = the occurrence the admin clicked, needed for „jen tento
// den“ / „tento a další“.
export function planAvailabilityChange(
  w: AvailabilityRow,
  {
    scope,
    date,
    change,
  }: { scope: AvailabilityScope; date: string | null; change: AvailabilityChange | null }
): AvailabilityRow[] {
  // A one-time block, or the whole series: one row in, (at most) one out.
  // („Tento a další“ from the very first day is the whole series too.)
  if (!isRepeating(w) || scope === "all" || !date || (scope === "following" && date <= w.startDate)) {
    if (!change) return [];
    if (!isRepeating(w)) {
      return [withChange(w, { ...change, frequency: undefined, endDate: undefined })];
    }
    return [withChange(w, change)];
  }

  const rows: AvailabilityRow[] = [];
  // The part before the clicked day keeps the old times.
  if (date > w.startDate) {
    rows.push({ ...w, endDate: shiftDateString(date, -1) });
  }

  if (scope === "following") {
    if (change) {
      rows.push(
        withChange(
          { ...w, startDate: date, weekday: weekdayOf(date) },
          { ...change, endDate: change.endDate === undefined ? w.endDate : change.endDate }
        )
      );
    }
    return rows;
  }

  // „Jen tento den“: the day itself as a one-time block (when edited), and
  // the series continuing from the next occurrence.
  if (change) {
    rows.push({
      ...withChange(w, { ...change, frequency: undefined, endDate: undefined }),
      startDate: date,
      endDate: date,
      weekday: weekdayOf(date),
      recurrenceUnit: "week",
      intervalWeeks: 1,
    });
  }
  const next = shiftDateString(date, stepDays(w));
  if (!w.endDate || next <= w.endDate) {
    rows.push({ ...w, startDate: next, weekday: weekdayOf(next) });
  }
  return rows;
}

// Blocks that are over (ended before today) are history: they no longer
// show in the Dostupnost list.
export function isPastWindow(w: Pick<AvailabilityRow, "endDate">, today = dateKeyLocal(new Date())) {
  return w.endDate !== null && w.endDate < today;
}
