"use client";

import { useMemo, useState } from "react";

import { AddEventDialog } from "@/components/admin/add-event-dialog";
import {
  EventDetailsDialog,
  type CalendarEvent,
} from "@/components/admin/event-details-dialog";
import { Button } from "@/components/ui/button";
import { dateKeyLocal, formatCzechWeekdayShort } from "@/lib/date";
import { cn } from "@/lib/utils";

const HOUR_HEIGHT = 56; // px
const MIN_EVENT_HEIGHT = 24; // px — keeps very short events tappable
const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 21;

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

export function WeekCalendar({
  week,
  days,
  events,
  assignments,
  todayDateStr,
}: {
  week: string;
  days: string[];
  events: CalendarEvent[];
  assignments: {
    assignmentId: string;
    clientId: string;
    clientName: string;
    serviceTypeId: string;
    serviceName: string;
  }[];
  todayDateStr: string;
}) {
  const [addDialog, setAddDialog] = useState<{
    date: string;
    startTime?: string;
    endTime?: string;
  } | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const { startHour, endHour } = useMemo(() => computeHourRange(events), [events]);
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const totalHeight = (endHour - startHour) * HOUR_HEIGHT;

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

  function openAddDialogFor(date: string, hour: number) {
    setAddDialog({
      date,
      startTime: `${String(hour).padStart(2, "0")}:00`,
      endTime: `${String(hour + 1).padStart(2, "0")}:00`,
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button
          size="sm"
          onClick={() => setAddDialog({ date: todayDateStr })}
        >
          + Přidat událost
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl ring-1 ring-foreground/10">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[3rem_repeat(7,1fr)]">
            <div />
            {days.map((day) => (
              <div
                key={day}
                className={cn(
                  "border-l border-border px-1 py-2 text-center",
                  day === todayDateStr && "bg-primary/5"
                )}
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
                className={cn(
                  "relative border-l border-border",
                  day === todayDateStr && "bg-primary/5"
                )}
                style={{ height: totalHeight }}
              >
                {hours.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    aria-label={`Přidat událost ${day} ${hour}:00`}
                    onClick={() => openAddDialogFor(day, hour)}
                    className="absolute inset-x-0 border-t border-border/60 hover:bg-muted/50"
                    style={{ top: (hour - startHour) * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  />
                ))}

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

                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEventId(event.id);
                      }}
                      className={cn(
                        "absolute inset-x-1 overflow-hidden rounded-lg px-1.5 py-1 text-left text-xs ring-1 transition-colors",
                        event.clientName
                          ? "bg-primary/10 text-foreground ring-primary/25 hover:bg-primary/15"
                          : "bg-muted text-muted-foreground ring-border hover:bg-muted/80"
                      )}
                      style={{ top, height }}
                    >
                      <p className="truncate font-medium">
                        {event.clientName ?? "Blokace"}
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
          week={week}
          initialDate={addDialog.date}
          initialStartTime={addDialog.startTime}
          initialEndTime={addDialog.endTime}
          assignments={assignments}
        />
      )}

      <EventDetailsDialog
        event={selectedEvent}
        onOpenChange={(open) => !open && setSelectedEventId(null)}
      />
    </div>
  );
}
