"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { useState } from "react";

import { deleteAvailabilityWindow } from "@/app/admin/actions";
import { Button } from "@/design-system/atoms/button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/design-system/organisms/sheet";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type {
  BookingCategory,
  getAvailabilityWindows,
} from "@/lib/db/queries/availability";
import { SERVICE_ICONS } from "@/lib/service-icons";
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
// by a day-grouped section header) lives on the pill itself.
function dayLabel(w: Window) {
  return w.recurrenceUnit === "day" ? "Denně" : WEEKDAY_SHORT[w.weekday];
}

function sortKey(w: Window) {
  // "Denně" first, then Monday–Sunday, then by start time within a day.
  const dayOrder = w.recurrenceUnit === "day" ? -1 : w.weekday === 0 ? 7 : w.weekday;
  return dayOrder * 1440 + timeToMinutes(w.startTime);
}

function timeToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

// Interval (if not every single week) and end date (if the block doesn't
// repeat forever) — the category itself is now the section header, so it's
// not repeated here.
function extraDetails(w: Window): string[] {
  const parts: string[] = [];
  if (w.recurrenceUnit === "week" && w.intervalWeeks > 1) {
    parts.push(`každé ${w.intervalWeeks} týdny`);
  }
  if (w.endDate) {
    parts.push(
      `do ${format(new Date(`${w.endDate}T00:00:00`), "d. M. yyyy", { locale: cs })}`
    );
  }
  return parts;
}

function WindowPill({ w }: { w: Window }) {
  const details = extraDetails(w);
  return (
    <form action={deleteAvailabilityWindow.bind(null, w.id)}>
      <button
        type="submit"
        className="group flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs hover:bg-destructive/10 hover:text-destructive"
      >
        {dayLabel(w)} {formatTime(w.startTime)}–{formatTime(w.endTime)}
        {details.length > 0 && (
          <span className="text-muted-foreground group-hover:text-destructive/70">
            · {details.join(" · ")}
          </span>
        )}
        <span className="text-muted-foreground group-hover:text-destructive">
          ✕
        </span>
      </button>
    </form>
  );
}

// New blocks are added by dragging in the calendar grid or via "Přidat" →
// Volný blok (see AddEventDialog) — this is just the browse/delete view for
// what already exists, tucked behind a button instead of a permanent side
// panel so the calendar grid gets the full width. Grouped by category
// (trénink/konzultace/masáž) rather than by weekday — a block open for more
// than one category shows up under each.
export function AvailabilityListDialog({
  windows,
  loadError,
  onAddClick,
}: {
  windows: Awaited<ReturnType<typeof getAvailabilityWindows>>;
  loadError: string | null;
  // Switches over to the "Přidat" dialog in Volný blok mode — this dialog
  // only browses/deletes what already exists, adding lives in one place.
  onAddClick: () => void;
}) {
  const [open, setOpen] = useState(false);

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
          Volné bloky pro rezervace tréninků, konzultací a masáží na webu.
        </p>

        {loadError && (
          <Alert>
            {loadError}
          </Alert>
        )}

        <div className="flex flex-col gap-3">
          {CATEGORY_OPTIONS.map(([value, label]) => {
            const Icon = SERVICE_ICONS[value];
            const categoryWindows = windows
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
                    <WindowPill key={w.id} w={w} />
                  ))}
                </div>
              </div>
            );
          })}

          {windows.length === 0 && !loadError && (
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
