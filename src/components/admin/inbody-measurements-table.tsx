"use client";

import { useState } from "react";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteInbodyMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { InbodyDetailDialog } from "@/components/inbody-detail-dialog";
import { SHOW_MORE_INITIAL_COUNT, ShowMoreToggle } from "@/components/show-more-list";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import { computeFormScore, type FormScoreProfile } from "@/lib/form-score";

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
  const [expanded, setExpanded] = useState(false);

  if (measurements.length === 0) {
    return <p className="text-sm text-muted-foreground">Zatím žádné InBody měření.</p>;
  }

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
              <th className="py-2 pr-4 font-medium">SMM</th>
              <th className="py-2 pr-4 font-medium">Tuk</th>
              <th className="py-2 pr-4 font-medium">BMI</th>
              <th className="py-2 pr-4 font-medium">Viscer. tuk</th>
              <th className="py-2 pr-4 font-medium">Skóre formy</th>
              <th className="py-2 pl-4" />
            </tr>
          </thead>
          <tbody>
            {shownRows.map((m) => (
              <tr key={m.id} className="border-b last:border-0">
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatDate(m.measuredAt)}</td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.weightKg)} kg</td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.smmKg)} kg</td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.bodyFatPercent)} %</td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.bmi)}</td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{m.visceralFatLevel}</td>
                <td className="py-2 pr-4 whitespace-nowrap tabular-nums">
                    {computeFormScore(profile, m)?.total ?? "—"}
                  </td>
                <td className="py-2 pl-4 text-right whitespace-nowrap">
                  {/* measurements is ascending, so the previous scan is the
                      one right before this one and the first is index 0. */}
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
