"use client";

import { useState } from "react";
import { Dumbbell } from "lucide-react";

import { AddMeetingDialog } from "@/components/admin/add-meeting-dialog";
import { MeetingDetailsDialog } from "@/components/admin/meeting-details-dialog";
import { CategoryFilter, useCategoryFilter } from "@/components/category-filter";
import { ShowMoreList } from "@/components/show-more-list";
import { Card, CardContent } from "@/components/ui/card";
import type { ClientMeetingEvent } from "@/lib/db/queries/meetings";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { cn } from "@/lib/utils";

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
      <Card interactive className={cn((faded || isCancelled) && "opacity-60")}>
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

  const categoryFilter = useCategoryFilter();

  const visibleMeetings = meetings.filter((m) => categoryFilter.matches(m.serviceCategory));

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
        <h2 className="text-lg font-medium tracking-tight">Termíny</h2>
        {assignments.length > 0 ? (
          <AddMeetingDialog clientId={clientId} assignments={assignments} />
        ) : (
          <span className="text-xs text-muted-foreground">
            Přidej klientovi službu
          </span>
        )}
      </div>

      {meetings.length > 0 && (
        <CategoryFilter active={categoryFilter.active} onToggle={categoryFilter.toggle} />
      )}

      {meetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Zatím žádný termín.</p>
      ) : visibleMeetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Žádný termín v této kategorii.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">
              Naplánované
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
              <ShowMoreList
                items={past}
                renderItem={(meeting) => (
                  <MeetingRow
                    key={meeting.id}
                    meeting={meeting}
                    faded
                    onSelect={() => setSelectedId(meeting.id)}
                  />
                )}
              />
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
