"use client";

import { useState } from "react";

import { AddConsultationDialog } from "@/components/admin/add-consultation-dialog";
import { ConsultationDetailsDialog } from "@/components/admin/consultation-details-dialog";
import { Card, CardContent } from "@/components/ui/card";
import type { ClientConsultation } from "@/lib/db/queries/consultations";
import { formatCzechDayMonth } from "@/lib/date";

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function ConsultationRow({
  consultation,
  onSelect,
}: {
  consultation: ClientConsultation;
  onSelect: () => void;
}) {
  const preview = consultation.notes ? stripHtml(consultation.notes) : "";

  return (
    <button type="button" onClick={onSelect} className="w-full text-left">
      <Card className="rounded-2xl transition-colors hover:bg-muted/50">
        <CardContent className="flex items-center gap-3">
          <span className="shrink-0 text-sm font-medium text-foreground">
            {formatCzechDayMonth(new Date(`${consultation.occurredAt}T00:00:00`))}
          </span>
          <span className="truncate text-sm text-muted-foreground">
            {preview || "Bez poznámky"}
          </span>
        </CardContent>
      </Card>
    </button>
  );
}

// A flat chronological log — consultations are dated journal entries, not
// scheduled/time-blocked sessions, so there's no upcoming/history split
// (that distinction belongs to the booking calendar, not here).
export function ClientConsultationsPanel({
  clientId,
  consultations,
}: {
  clientId: string;
  consultations: ClientConsultation[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = consultations.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium tracking-tight">Konzultace</h2>
        <AddConsultationDialog clientId={clientId} />
      </div>

      {consultations.length === 0 ? (
        <p className="text-sm text-muted-foreground">Zatím žádná konzultace.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {consultations.map((consultation) => (
            <ConsultationRow
              key={consultation.id}
              consultation={consultation}
              onSelect={() => setSelectedId(consultation.id)}
            />
          ))}
        </div>
      )}

      <ConsultationDetailsDialog
        clientId={clientId}
        consultation={selected}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  );
}
