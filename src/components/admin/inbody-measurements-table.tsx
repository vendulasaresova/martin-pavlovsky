"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteInbodyMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/design-system/molecules/delete-icon-button";
import { InbodyDetailDialog } from "@/components/inbody-detail-dialog";
import { SHOW_MORE_INITIAL_COUNT } from "@/design-system/molecules/show-more-list";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import { computeFormScore, type FormScoreProfile } from "@/lib/form-score";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { DataTable } from "@/design-system/organisms/data-table";

function formatDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M. yyyy", { locale: cs });
}

function formatNumber(n: number) {
  return n.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

export function InbodyMeasurementsTable({
  clientId,
  measurements,
  profile,
}: {
  clientId: string;
  measurements: ClientInbodyMeasurement[];
  profile: FormScoreProfile | null;
}) {
    if (measurements.length === 0) {
    return <EmptyState>Zatím žádné InBody měření.</EmptyState>;
  }

  const rows = [...measurements].reverse();

  return (
    <DataTable
      caption="InBody měření"
      columns={["Datum", "Hmotnost", "SMM", "Tuk", "BMI", "Viscer. tuk", "Skóre formy", { header: <span className="sr-only">Akce</span> }]}
      rows={rows.map((m) => ({
        key: m.id,
        cells: [
          formatDate(m.measuredAt),
          `${formatNumber(m.weightKg)} kg`,
          `${formatNumber(m.smmKg)} kg`,
          `${formatNumber(m.bodyFatPercent)} %`,
          formatNumber(m.bmi),
          m.visceralFatLevel,
          computeFormScore(profile, m)?.total ?? "—",
          // measurements is ascending, so the previous scan is the one right before this one and
          // the first is index 0.
          <span key="actions" className="inline-flex items-center gap-1">
            <InbodyDetailDialog
              measurement={m}
              previous={measurements[measurements.indexOf(m) - 1] ?? null}
              first={measurements[0] ?? null}
              clientId={clientId}
              profile={profile}
            />
            <DeleteIconButton
              label="Smazat"
              confirmMessage="Opravdu smazat toto InBody měření?"
              onDelete={() => deleteInbodyMeasurement(clientId, m.id)}
            />
          </span>,
        ],
      }))}
      initialVisible={SHOW_MORE_INITIAL_COUNT}
      history
    />
  );
}
