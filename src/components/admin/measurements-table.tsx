"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/design-system/molecules/delete-icon-button";
import { SHOW_MORE_INITIAL_COUNT } from "@/design-system/molecules/show-more-list";
import type { ClientMeasurement } from "@/lib/db/queries/measurements";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { DataTable } from "@/design-system/organisms/data-table";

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
    if (measurements.length === 0) {
    return (
      <EmptyState>Zatím žádná měření.</EmptyState>
    );
  }

  // Newest first — chart above reads chronologically, table reads as a log.
  const rows = [...measurements].reverse();

  return (
    <DataTable
      caption="Měření hmotnosti"
      columns={[
        "Datum",
        "Hmotnost",
        { header: "Poznámka", align: "start", muted: true },
        { header: <span className="sr-only">Akce</span> },
      ]}
      rows={rows.map((measurement) => ({
        key: measurement.id,
        cells: [
          formatDate(measurement.measuredAt),
          `${formatWeight(measurement.weightKg)} kg`,
          measurement.note ?? "—",
          <DeleteIconButton
            key="delete"
            label="Smazat"
            confirmMessage="Opravdu smazat toto měření?"
            onDelete={() => deleteMeasurement(clientId, measurement.id)}
          />,
        ],
      }))}
      initialVisible={SHOW_MORE_INITIAL_COUNT}
      history
    />
  );
}
