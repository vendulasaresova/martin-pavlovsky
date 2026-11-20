"use client";

import { Pencil } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AddEventDialog, type AddEventMode } from "@/components/admin/add-event-dialog";
import { AvailabilityEditSheet } from "@/components/admin/availability-edit-sheet";
import { AvailabilityListDialog } from "@/components/admin/availability-list-dialog";
import {
  EventDetailsDialog,
  type CalendarEvent,
} from "@/components/admin/event-details-dialog";
import { Button } from "@/design-system/atoms/button";
import type { getAvailabilityWindows } from "@/lib/db/queries/availability";
import { dateKeyLocal, formatCzechWeekdayShort } from "@/lib/date";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { cn } from "@/lib/utils";

const HOUR_HEIGHT = 56; // px
const MIN_EVENT_HEIGHT = 24; // px — keeps very short events tappable
const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 21;
const SNAP_MINUTES = 15;
const CLICK_DEFAULT_MINUTES = 60; // a drag too short to be deliberate becomes a plain 1h click-to-add

// Surname-first for the grid's cramped single line — first names repeat
// a lot in a small client base, surnames are what actually tells clients
// apart at a glance. Only reorders here; every other view keeps the name
// as stored ("Jméno Příjmení").
function surnameFirst(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return fullName;
  const surname = parts[parts.length - 1];
  const rest = parts.slice(0, -1).join(" ");
  return `${surname} ${rest}`;
}

function computeHourRange(events: CalendarEvent[]) {
  let startHour = DEFAULT_START_HOUR;
  let endHour = DEFAULT_END_HOUR;
  for (const event of events) {
    startHour = Math.min(startHour, event.startsAt.getHours());
    const endsAtHour =
      event.endsAt.getMinutes() > 0
        ? event.endsAt.getHours() + 1
        : event.endsAt.getHours();
    endHour = Math.max(endHour, endsAtHour);
  }
  return { startHour, endHour };
}

function timeStringToMinutes(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

// Mirrors get_public_available_slots' date-matching (see 0045 migration):
// on/after start_date, on/before end_date (if any), and for weekly
// recurrence exactly on multiples of intervalWeeks weeks from start_date —
// which stepping in whole 7-day multiples keeps on the same weekday
// automatically, so no separate weekday check is needed here either.
function windowAppliesOnDay(
  w: Awaited<ReturnType<typeof getAvailabilityWindows>>[number],
  dayDateString: string
) {
  const day = new Date(`${dayDateString}T00:00:00`);
  const start = new Date(`${w.startDate}T00:00:00`);
  if (day < start) return false;
  if (w.endDate && day > new Date(`${w.endDate}T00:00:00`)) return false;
  if (w.recurrenceUnit === "day") return true;
  const diffDays = Math.round((day.getTime() - start.getTime()) / 86_400_000);
  return diffDays % (7 * w.intervalWeeks) === 0;
}

export function WeekCalendar({
  windowStart,
  days,
  events,
  assignments,
  todayDateStr,
  availabilityWindows,
  availabilityError,
}: {
  windowStart: string;
  days: string[];
  events: CalendarEvent[];
  assignments: {
    clientId: string;
    clientName: string;
    serviceCategory: string;
  }[];
  todayDateStr: string;
  availabilityWindows: Awaited<ReturnType<typeof getAvailabilityWindows>>;
  availabilityError: string | null;
}) {
  const [addDialog, setAddDialog] = useState<{
    date: string;
    startTime?: string;
    endTime?: string;
    mode?: AddEventMode;
  } | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  // The Dostupnost block being edited, and the day it was clicked on (null
  // when opened from the list: the whole series).
  const [editAvailability, setEditAvailability] = useState<{
    window: (typeof availabilityWindows)[number];
    date: string | null;
  } | null>(null);
  // Click-and-drag-to-create state: null when not dragging. `columnTop` is
  // the day column's viewport offset captured at pointerdown, so pointermove
  // (which keeps firing on this element via setPointerCapture even once the
  // cursor leaves it) can convert clientY to minutes-from-startHour without
  // re-querying the DOM on every move.
  const [drag, setDrag] = useState<{
    day: string;
    columnTop: number;
    anchorMinutes: number;
    currentMinutes: number;
  } | null>(null);

  const { startHour, endHour } = useMemo(() => computeHourRange(events), [events]);
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const totalHeight = (endHour - startHour) * HOUR_HEIGHT;

  // Drives the current-time line — ticks every 30s rather than reading
  // Date.now() directly at render time, so the line actually moves without
  // needing some other state change to trigger a re-render.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const nowDateKey = dateKeyLocal(now);
  const nowMinutesFromStart = (() => {
    const raw = (now.getHours() - startHour) * 60 + now.getMinutes();
    return raw >= 0 && raw <= (endHour - startHour) * 60 ? raw : null;
  })();

  const availabilityByDay = useMemo(() => {
    const map = new Map<string, typeof availabilityWindows>();
    for (const day of days) {
      map.set(
        day,
        availabilityWindows.filter((w) => windowAppliesOnDay(w, day))
      );
    }
    return map;
  }, [availabilityWindows, days]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = dateKeyLocal(event.startsAt);
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;

  function minutesFromPointer(clientY: number, columnTop: number) {
    const raw = ((clientY - columnTop) / HOUR_HEIGHT) * 60;
    const snapped = Math.round(raw / SNAP_MINUTES) * SNAP_MINUTES;
    return Math.min(Math.max(snapped, 0), (endHour - startHour) * 60);
  }

  function minutesToTime(minutesFromStartHour: number) {
    const totalMinutes = startHour * 60 + minutesFromStartHour;
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  function handleColumnPointerDown(day: string, e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return; // left click / touch only, not right-click
    const columnTop = e.currentTarget.getBoundingClientRect().top;
    const minutes = minutesFromPointer(e.clientY, columnTop);
    setDrag({ day, columnTop, anchorMinutes: minutes, currentMinutes: minutes });
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleColumnPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag) return;
    const minutes = minutesFromPointer(e.clientY, drag.columnTop);
    setDrag((current) => current && { ...current, currentMinutes: minutes });
  }

  function handleColumnPointerUp() {
    if (!drag) return;
    const startMinutes = Math.min(drag.anchorMinutes, drag.currentMinutes);
    const dragged = Math.abs(drag.currentMinutes - drag.anchorMinutes);
    // A drag shorter than one snap step reads as a plain click — keep the
    // original "click an hour" convenience instead of creating a near-zero
    // length block.
    const endMinutes =
      dragged >= SNAP_MINUTES
        ? startMinutes + dragged
        : startMinutes + CLICK_DEFAULT_MINUTES;

    setAddDialog({
      date: drag.day,
      startTime: minutesToTime(startMinutes),
      endTime: minutesToTime(Math.min(endMinutes, (endHour - startHour) * 60)),
    });
    setDrag(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end gap-2">
        <AvailabilityListDialog
          windows={availabilityWindows}
          loadError={availabilityError}
          onAddClick={() => setAddDialog({ date: todayDateStr, mode: "block" })}
          onEdit={(window) => setEditAvailability({ window, date: null })}
        />
        <Button size="sm" onClick={() => setAddDialog({ date: todayDateStr })}>
          Přidat
        </Button>
      </div>

      <div className="overflow-x-auto rounded-card ring-1 ring-foreground/10">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[3rem_repeat(7,1fr)]">
            <div />
            {days.map((day) => (
              <div
                key={day}
                className="border-l border-border px-1 py-2 text-center"
              >
                <div className="text-xs text-muted-foreground">
                  {formatCzechWeekdayShort(day)}
                </div>
                <div
                  className={cn(
                    "text-sm",
                    day === todayDateStr && "font-medium text-primary"
                  )}
                >
                  {Number(day.slice(8, 10))}.{Number(day.slice(5, 7))}.
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[3rem_repeat(7,1fr)] border-t border-border">
            <div className="relative" style={{ height: totalHeight }}>
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground"
                  style={{ top: (hour - startHour) * HOUR_HEIGHT }}
                >
                  {hour}:00
                </div>
              ))}
            </div>

            {days.map((day) => (
              <div
                key={day}
                className="relative touch-none border-l border-border"
                style={{ height: totalHeight }}
                onPointerDown={(e) => handleColumnPointerDown(day, e)}
                onPointerMove={handleColumnPointerMove}
                onPointerUp={handleColumnPointerUp}
                onPointerCancel={() => setDrag(null)}
              >
                {hours.map((hour) => (
                  <div
                    key={hour}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 border-t border-border/60"
                    style={{ top: (hour - startHour) * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  />
                ))}

                {(availabilityByDay.get(day) ?? []).map((w) => {
                  const startMinutes =
                    timeStringToMinutes(w.startTime) - startHour * 60;
                  const endMinutes = timeStringToMinutes(w.endTime) - startHour * 60;
                  const clampedStart = Math.max(0, startMinutes);
                  const clampedEnd = Math.min(
                    (endHour - startHour) * 60,
                    endMinutes
                  );
                  if (clampedEnd <= clampedStart) return null;

                  const timeLabel = `${w.startTime.slice(0, 5)}–${w.endTime.slice(0, 5)}`;
                  return (
                    <div
                      key={w.id}
                      className="pointer-events-none absolute inset-x-0 bg-foreground/5"
                      style={{
                        top: (clampedStart / 60) * HOUR_HEIGHT,
                        height: ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT,
                      }}
                    >
                      {/* The shaded block itself stays click-through (a
                          click there adds an event); this corner button
                          edits the block for this very day. Above events
                          so it stays reachable when one starts here. */}
                      <button
                        type="button"
                        aria-label={`Upravit dostupnost ${formatCzechWeekdayShort(day)} ${timeLabel}`}
                        title={`Upravit dostupnost ${timeLabel}`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditAvailability({ window: w, date: day });
                        }}
                        className="pointer-events-auto absolute top-1 right-1 z-20 flex size-6 items-center justify-center rounded-full bg-background/90 text-muted-foreground ring-1 ring-border transition-colors hover:bg-background hover:text-foreground"
                      >
                        <Pencil className="size-3" strokeWidth={2} />
                      </button>
                    </div>
                  );
                })}

                {day === nowDateKey && nowMinutesFromStart !== null && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                    style={{ top: (nowMinutesFromStart / 60) * HOUR_HEIGHT }}
                  >
                    <span className="-ml-[3px] size-1.5 shrink-0 rounded-full bg-primary" />
                    <span className="h-px flex-1 bg-primary" />
                  </div>
                )}

                {drag && drag.day === day && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1 flex items-center justify-center overflow-hidden rounded-control bg-primary/20 ring-2 ring-primary/50"
                    style={{
                      top:
                        (Math.min(drag.anchorMinutes, drag.currentMinutes) / 60) *
                        HOUR_HEIGHT,
                      height: Math.max(
                        MIN_EVENT_HEIGHT,
                        (Math.abs(drag.currentMinutes - drag.anchorMinutes) / 60) *
                          HOUR_HEIGHT
                      ),
                    }}
                  >
                    <span className="truncate px-1 text-2xs font-medium text-primary">
                      {minutesToTime(Math.min(drag.anchorMinutes, drag.currentMinutes))}–
                      {minutesToTime(Math.max(drag.anchorMinutes, drag.currentMinutes))}
                    </span>
                  </div>
                )}

                {(eventsByDay.get(day) ?? []).map((event) => {
                  const startMinutes =
                    (event.startsAt.getHours() - startHour) * 60 +
                    event.startsAt.getMinutes();
                  const durationMinutes = Math.max(
                    1,
                    (event.endsAt.getTime() - event.startsAt.getTime()) / 60000
                  );
                  const top = (startMinutes / 60) * HOUR_HEIGHT;
                  const height = Math.max(
                    MIN_EVENT_HEIGHT,
                    (durationMinutes / 60) * HOUR_HEIGHT
                  );

                  const Icon = event.serviceCategory
                    ? SERVICE_ICONS[event.serviceCategory]
                    : null;
                  const isPast = event.endsAt.getTime() < now.getTime();

                  return (
                    <button
                      key={event.id}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEventId(event.id);
                      }}
                      className={cn(
                        "absolute inset-x-1 overflow-hidden rounded-control px-1.5 py-1 text-left text-xs ring-1 transition-all",
                        event.clientName
                          ? "bg-primary/10 text-foreground ring-primary/25 hover:bg-primary/15"
                          : "bg-muted text-muted-foreground ring-border hover:bg-muted/80",
                        // Already happened — same shape/colors, just faded,
                        // so today's remaining slots stand out at a glance.
                        isPast && "opacity-45 saturate-50 hover:opacity-70"
                      )}
                      style={{ top, height }}
                    >
                      <p className="flex items-center gap-1 truncate font-medium">
                        {Icon && <Icon className="size-3 shrink-0" strokeWidth={2} />}
                        <span className="truncate">
                          {event.clientName ? surnameFirst(event.clientName) : "Blokace"}
                        </span>
                      </p>
                      {event.serviceName && (
                        <p className="truncate opacity-70">{event.serviceName}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {addDialog && (
        <AddEventDialog
          open={addDialog !== null}
          onOpenChange={(open) => !open && setAddDialog(null)}
          windowStart={windowStart}
          initialDate={addDialog.date}
          initialStartTime={addDialog.startTime}
          initialEndTime={addDialog.endTime}
          initialMode={addDialog.mode}
          assignments={assignments}
        />
      )}

      <AvailabilityEditSheet
        window={editAvailability?.window ?? null}
        date={editAvailability?.date ?? null}
        onOpenChange={(open) => !open && setEditAvailability(null)}
      />

      <EventDetailsDialog
        event={selectedEvent}
        onOpenChange={(open) => !open && setSelectedEventId(null)}
      />
    </div>
  );
}
