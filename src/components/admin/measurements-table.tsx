"use client";

import { useState } from "react";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { SHOW_MORE_INITIAL_COUNT, ShowMoreCell, ShowMoreToggle } from "@/components/show-more-list";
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
  // All rows are rendered; the older ones just collapsed (see ShowMoreCell).
  const lastVisible = expanded ? rows.length - 1 : SHOW_MORE_INITIAL_COUNT - 1;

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
            {rows.map((measurement, index) => {
              const collapsed = index > lastVisible;
              const py = collapsed ? "py-0" : "py-2";
              return (
                <tr
                  key={measurement.id}
                  inert={collapsed}
                  aria-hidden={collapsed || undefined}
                  className={index < lastVisible ? "border-b" : undefined}
                >
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>
                      {formatDate(measurement.measuredAt)}
                    </ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>
                      {formatWeight(measurement.weightKg)} kg
                    </ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 text-muted-foreground`}>
                    <ShowMoreCell collapsed={collapsed}>
                      {measurement.note ?? "—"}
                    </ShowMoreCell>
                  </td>
                  <td className={`${py} pl-4 text-right`}>
                    <ShowMoreCell collapsed={collapsed}>
                      <DeleteIconButton
                        label="Smazat"
                        confirmMessage="Opravdu smazat toto měření?"
                        onDelete={() => deleteMeasurement(clientId, measurement.id)}
                      />
                    </ShowMoreCell>
                  </td>
                </tr>
              );
            })}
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
