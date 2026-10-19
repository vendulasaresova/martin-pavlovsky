"use client";

import { useState } from "react";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { SHOW_MORE_INITIAL_COUNT, ShowMoreToggle } from "@/components/show-more-list";
import type { ClientMeasurement } from "@/lib/db/queries/measurements";

function formatDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M. yyyy", { locale: cs });
}

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

export function MeasurementsTable({
  clientId,
  measurements,
}: {
  clientId: string;
  measurements: ClientMeasurement[];
}) {
  const [expanded, setExpanded] = useState(false);

  if (measurements.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Zatím žádná měření.</p>
    );
  }

  // Newest first — chart above reads chronologically, table reads as a log.
  const rows = [...measurements].reverse();
  const shownRows = expanded ? rows : rows.slice(0, SHOW_MORE_INITIAL_COUNT);

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Datum</th>
              <th className="py-2 pr-4 font-medium">Hmotnost</th>
              <th className="py-2 pr-4 font-medium">Poznámka</th>
              <th className="py-2 pl-4" />
            </tr>
          </thead>
          <tbody>
            {shownRows.map((measurement) => (
              <tr key={measurement.id} className="border-b last:border-0">
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
                  {formatDate(measurement.measuredAt)}
                </td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
                  {formatWeight(measurement.weightKg)} kg
                </td>
                <td className="py-2 pr-4 text-muted-foreground">
                  {measurement.note ?? "—"}
                </td>
                <td className="py-2 pl-4 text-right">
                  <DeleteIconButton
                    label="Smazat"
                    confirmMessage="Opravdu smazat toto měření?"
                    onDelete={() => deleteMeasurement(clientId, measurement.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowMoreToggle
        hiddenCount={rows.length - SHOW_MORE_INITIAL_COUNT}
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
      />
    </div>
  );
}
