"use client";

import { useState } from "react";

import { AddConsultationDialog } from "@/components/admin/add-consultation-dialog";
import { ConsultationDetailsDialog } from "@/components/admin/consultation-details-dialog";
import { Card, CardContent } from "@/components/ui/card";
import type { ClientConsultationEvent } from "@/lib/db/queries/consultations";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { cn } from "@/lib/utils";

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function ConsultationRow({
  consultation,
  faded,
  onSelect,
}: {
  consultation: ClientConsultationEvent;
  faded: boolean;
  onSelect: () => void;
}) {
  const preview = consultation.notes ? stripHtml(consultation.notes) : "";
  const isCancelled = consultation.status === "cancelled";

  return (
    <button type="button" onClick={onSelect} className="w-full text-left">
      <Card
        className={cn(
          "rounded-2xl transition-colors hover:bg-muted/50",
          (faded || isCancelled) && "opacity-60"
        )}
      >
        <CardContent className="flex items-center gap-3">
          <div className="flex shrink-0 flex-col">
            <span className="text-sm font-medium text-foreground">
              {formatCzechDayMonth(consultation.startsAt)}
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatCzechTime(consultation.startsAt)}
            </span>
          </div>
          {consultation.serviceName && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {consultation.serviceName}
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

export function ClientConsultationsPanel({
  clientId,
  assignments,
  consultations,
}: {
  clientId: string;
  assignments: { assignmentId: string; serviceName: string }[];
  consultations: ClientConsultationEvent[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = consultations.find((c) => c.id === selectedId) ?? null;

  // Captured once rather than read directly during render (Date.now() is
  // impure) — this panel doesn't need to live-tick, just be correct as of
  // when the page loaded.
  const [now] = useState(() => Date.now());
  const upcoming = consultations
    .filter((c) => c.endsAt.getTime() >= now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const past = consultations
    .filter((c) => c.endsAt.getTime() < now)
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium tracking-tight">Konzultace</h2>
        {assignments.length > 0 ? (
          <AddConsultationDialog clientId={clientId} assignments={assignments} />
        ) : (
          <span className="text-xs text-muted-foreground">
            Přidej klientovi výživovou službu
          </span>
        )}
      </div>

      {consultations.length === 0 ? (
        <p className="text-sm text-muted-foreground">Zatím žádná konzultace.</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">
              Nadcházející
            </h3>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nic naplánováno.</p>
            ) : (
              upcoming.map((consultation) => (
                <ConsultationRow
                  key={consultation.id}
                  consultation={consultation}
                  faded={false}
                  onSelect={() => setSelectedId(consultation.id)}
                />
              ))
            )}
          </div>

          {past.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">
                Proběhlé
              </h3>
              {past.map((consultation) => (
                <ConsultationRow
                  key={consultation.id}
                  consultation={consultation}
                  faded
                  onSelect={() => setSelectedId(consultation.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ConsultationDetailsDialog
        clientId={clientId}
        consultation={selected}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
