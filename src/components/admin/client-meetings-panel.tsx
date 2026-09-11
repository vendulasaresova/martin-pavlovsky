"use client";

import { useState } from "react";
import { Dumbbell } from "lucide-react";

import { AddMeetingDialog } from "@/components/admin/add-meeting-dialog";
import { MeetingDetailsDialog } from "@/components/admin/meeting-details-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type { ClientMeetingEvent } from "@/lib/db/queries/meetings";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { cn } from "@/lib/utils";

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  keyof typeof BOOKING_CATEGORY_LABELS,
  string,
][];

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function MeetingRow({
  meeting,
  faded,
  onSelect,
}: {
  meeting: ClientMeetingEvent;
  faded: boolean;
  onSelect: () => void;
}) {
  const preview = meeting.notes ? stripHtml(meeting.notes) : "";
  const isCancelled = meeting.status === "cancelled";
  const Icon = SERVICE_ICONS[meeting.serviceCategory ?? ""] ?? Dumbbell;

  return (
    <button type="button" onClick={onSelect} className="w-full text-left">
      <Card
        className={cn(
          "rounded-2xl transition-colors hover:bg-muted/50",
          (faded || isCancelled) && "opacity-60"
        )}
      >
        <CardContent className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
            <Icon className="size-4" strokeWidth={1.5} />
          </div>
          <div className="flex shrink-0 flex-col">
            <span className="text-sm font-medium text-foreground">
              {formatCzechDayMonth(meeting.startsAt)}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatCzechTime(meeting.startsAt)}
            </span>
          </div>
          {meeting.serviceName && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {meeting.serviceName}
            </span>
          )}
          <span className="min-w-0 max-w-[50%] truncate text-sm text-muted-foreground">
            {isCancelled ? "Zrušeno" : preview || "Bez poznámky"}
          </span>
        </CardContent>
      </Card>
    </button>
  );
}

export function ClientMeetingsPanel({
  clientId,
  assignments,
  meetings,
}: {
  clientId: string;
  assignments: { assignmentId: string; serviceName: string }[];
  meetings: ClientMeetingEvent[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = meetings.find((m) => m.id === selectedId) ?? null;

  // All categories visible by default — the filter is for narrowing down,
  // not an opt-in.
  const [activeCategories, setActiveCategories] = useState<Set<string>>(
    () => new Set(CATEGORY_OPTIONS.map(([value]) => value))
  );

  function toggleCategory(value: string) {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      return next;
    });
  }

  // A meeting whose service category we don't recognize (shouldn't happen —
  // every client meeting is tied to a real service) stays visible rather
  // than silently disappearing behind the filter.
  const visibleMeetings = meetings.filter(
    (m) => !m.serviceCategory || activeCategories.has(m.serviceCategory)
  );

  // Captured once rather than read directly during render (Date.now() is
  // impure) — this panel doesn't need to live-tick, just be correct as of
  // when the page loaded.
  const [now] = useState(() => Date.now());
  const upcoming = visibleMeetings
    .filter((m) => m.endsAt.getTime() >= now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const past = visibleMeetings
    .filter((m) => m.endsAt.getTime() < now)
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium tracking-tight">Setkání</h2>
        {assignments.length > 0 ? (
          <AddMeetingDialog clientId={clientId} assignments={assignments} />
        ) : (
          <span className="text-xs text-muted-foreground">
            Přidej klientovi službu
          </span>
        )}
      </div>

      {meetings.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_OPTIONS.map(([value, label]) => {
            const active = activeCategories.has(value);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCategory(value)}
                className={cn(
                  "rounded-full border border-input px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {meetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Zatím žádné setkání.</p>
      ) : visibleMeetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Žádné setkání v této kategorii.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">
              Nadcházející
            </h3>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nic naplánováno.</p>
            ) : (
              upcoming.map((meeting) => (
                <MeetingRow
                  key={meeting.id}
                  meeting={meeting}
                  faded={false}
                  onSelect={() => setSelectedId(meeting.id)}
                />
              ))
            )}
          </div>

          {past.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">
                Proběhlé
              </h3>
              {past.map((meeting) => (
                <MeetingRow
                  key={meeting.id}
                  meeting={meeting}
                  faded
                  onSelect={() => setSelectedId(meeting.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <MeetingDetailsDialog
        clientId={clientId}
        meeting={selected}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
