"use client";

import { useState } from "react";
import { Dumbbell } from "lucide-react";

import { AddMeetingDialog } from "@/components/admin/add-meeting-dialog";
import { MeetingDetailsDialog } from "@/components/admin/meeting-details-dialog";
import { ShowMoreList } from "@/design-system/molecules/show-more-list";
import type { ClientMeetingEvent } from "@/lib/db/queries/meetings";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { StatusBadge } from "@/design-system/molecules/status-badge";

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
    <ListItem
      muted={faded || isCancelled}
      onActivate={onSelect}
      leading={
        <IconChip size="sm">
          <Icon className="size-4" strokeWidth={1.5} />
        </IconChip>
      }
      title={formatCzechDayMonth(meeting.startsAt)}
      description={[formatCzechTime(meeting.startsAt), meeting.serviceName, isCancelled ? null : preview || "Bez poznámky"]
        .filter(Boolean)
        .join(" · ")}
      // Same "Zrušeno" badge the client sees on Termíny, so a cancelled
      // booking stands out from the greyed-out past ones at a glance.
      trailing={isCancelled && <StatusBadge status="cancelled" />}
    />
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

  // Captured once rather than read directly during render (Date.now() is
  // impure) — this panel doesn't need to live-tick, just be correct as of
  // when the page loaded.
  const [now] = useState(() => Date.now());
  const upcoming = meetings
    .filter((m) => m.endsAt.getTime() >= now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const past = meetings
    .filter((m) => m.endsAt.getTime() < now)
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-h2">Termíny</h2>
        {assignments.length > 0 ? (
          <AddMeetingDialog clientId={clientId} assignments={assignments} />
        ) : (
          <span className="text-xs text-muted-foreground">
            Přidej klientovi službu
          </span>
        )}
      </div>

      {meetings.length === 0 ? (
        <EmptyState>Zatím žádný termín.</EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-h4 text-muted-foreground">
              Naplánované
            </h3>
            {upcoming.length === 0 ? (
              <EmptyState>Nic naplánováno.</EmptyState>
            ) : (
              <ItemList variant="divided">
                {upcoming.map((meeting) => (
                  <MeetingRow
                    key={meeting.id}
                    meeting={meeting}
                    faded={false}
                    onSelect={() => setSelectedId(meeting.id)}
                  />
                ))}
              </ItemList>
            )}
          </div>

          {past.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-h4 text-muted-foreground">
                Proběhlé
              </h3>
              <ShowMoreList
                history
                items={past}
                itemList="divided"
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
