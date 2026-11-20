"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { useState } from "react";

import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type {
  BookingCategory,
  getAvailabilityWindows,
} from "@/lib/db/queries/availability";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { isPastWindow, isRepeating } from "@/lib/availability-edit";
import { todayDateString } from "@/lib/date";
import { Alert } from "@/design-system/molecules/alert";
import { EmptyState } from "@/design-system/molecules/empty-state";

// 0 = neděle … 6 = sobota, matching availability_windows.weekday.
const WEEKDAY_SHORT: Record<number, string> = {
  0: "Ne",
  1: "Po",
  2: "Út",
  3: "St",
  4: "Čt",
  5: "Pá",
  6: "So",
};

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  BookingCategory,
  string,
][];

function formatTime(value: string) {
  return value.slice(0, 5);
}

type Window = Awaited<ReturnType<typeof getAvailabilityWindows>>[number];

// A block sorts and displays the same way regardless of which category
// section it's rendered under, so the day/time context (no longer implied
// by a day-grouped section header) lives on the pill itself. A one-time
// block shows its date instead of the weekday.
function dayLabel(w: Window) {
  if (!isRepeating(w)) {
    return `${WEEKDAY_SHORT[w.weekday]} ${format(new Date(`${w.startDate}T00:00:00`), "d. M.", { locale: cs })}`;
  }
  return w.recurrenceUnit === "day" ? "Denně" : WEEKDAY_SHORT[w.weekday];
}

function sortKey(w: Window) {
  // "Denně" first, then Monday–Sunday, then by start time within a day;
  // a series split by an edit keeps its parts in date order.
  const dayOrder = w.recurrenceUnit === "day" ? -1 : w.weekday === 0 ? 7 : w.weekday;
  return dayOrder * 1440 + timeToMinutes(w.startTime) + Date.parse(w.startDate) / 1e13;
}

function timeToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

function shortDate(date: string) {
  return format(new Date(`${date}T00:00:00`), "d. M. yyyy", { locale: cs });
}

// Interval (if not every single week), a start still ahead (a series an
// edit split off), and end date (if the block doesn't repeat forever) —
// the category itself is the section header, so it's not repeated here.
function extraDetails(w: Window, today: string): string[] {
  if (!isRepeating(w)) return [];
  const parts: string[] = [];
  if (w.recurrenceUnit === "week" && w.intervalWeeks > 1) {
    parts.push(`každé ${w.intervalWeeks} týdny`);
  }
  if (w.startDate > today) parts.push(`od ${shortDate(w.startDate)}`);
  if (w.endDate) parts.push(`do ${shortDate(w.endDate)}`);
  return parts;
}

function WindowPill({ w, today, onEdit }: { w: Window; today: string; onEdit: (w: Window) => void }) {
  const details = extraDetails(w, today);
  return (
    <button
      type="button"
      onClick={() => onEdit(w)}
      className="flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs hover:bg-selected"
    >
      {dayLabel(w)} {formatTime(w.startTime)}–{formatTime(w.endTime)}
      {details.length > 0 && (
        <span className="text-muted-foreground">· {details.join(" · ")}</span>
      )}
    </button>
  );
}

// New blocks are added by dragging in the calendar grid or via "Přidat" →
// Volný blok (see AddEventDialog) — this is just the browse/delete view for
// what already exists (click a block to edit or delete it), tucked behind a button instead of a permanent side
// panel so the calendar grid gets the full width. Grouped by category
// (trénink/konzultace/masáž) rather than by weekday — a block open for more
// than one category shows up under each.
export function AvailabilityListDialog({
  windows,
  loadError,
  onAddClick,
  onEdit,
}: {
  windows: Awaited<ReturnType<typeof getAvailabilityWindows>>;
  loadError: string | null;
  // Switches over to the "Přidat" dialog in Volný blok mode — this dialog
  // only browses/deletes what already exists, adding lives in one place.
  onAddClick: () => void;
  // Opens the edit sheet for the whole series (no particular day).
  onEdit: (w: Window) => void;
}) {
  const [open, setOpen] = useState(false);
  const today = todayDateString();
  // Blocks that already ended are history, not something to manage.
  const current = windows.filter((w) => !isPastWindow(w, today));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" variant="outline" />}>
        Dostupnost
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Dostupnost</SheetTitle>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-4">
          <p className="text-xs text-muted-foreground">
          Volné bloky pro rezervace tréninků, konzultací a masáží na webu. Kliknutím blok upravíš nebo smažeš.
        </p>

        {loadError && (
          <Alert>
            {loadError}
          </Alert>
        )}

        <div className="flex flex-col gap-3">
          {CATEGORY_OPTIONS.map(([value, label]) => {
            const Icon = SERVICE_ICONS[value];
            const categoryWindows = current
              .filter((w) => w.categories.includes(value))
              .sort((a, b) => sortKey(a) - sortKey(b));
            if (categoryWindows.length === 0) return null;

            return (
              <div key={value} className="flex flex-col gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Icon className="size-3.5" strokeWidth={1.75} />
                  {label}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {categoryWindows.map((w) => (
                    <WindowPill
                      key={w.id}
                      w={w}
                      today={today}
                      onEdit={(window) => {
                        setOpen(false);
                        onEdit(window);
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {current.length === 0 && !loadError && (
            <EmptyState>Zatím žádné bloky.</EmptyState>
          )}
        </div>
        </SheetBody>
        <SheetFooter>
          <Button
            size="sm"
            onClick={() => {
              setOpen(false);
              onAddClick();
            }}
          >
            + Přidat dostupnost
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
