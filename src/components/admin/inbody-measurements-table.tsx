"use client";

import { useState } from "react";
import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteInbodyMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import { InbodyDetailDialog } from "@/components/inbody-detail-dialog";
import { SHOW_MORE_INITIAL_COUNT, ShowMoreCell, ShowMoreToggle } from "@/components/show-more-list";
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
              <th className="py-2 pr-4 font-medium">SMM</th>
              <th className="py-2 pr-4 font-medium">Tuk</th>
              <th className="py-2 pr-4 font-medium">BMI</th>
              <th className="py-2 pr-4 font-medium">Viscer. tuk</th>
              <th className="py-2 pr-4 font-medium">Skóre formy</th>
              <th className="py-2 pl-4" />
            </tr>
          </thead>
          <tbody>
            {rows.map((m, index) => {
              const collapsed = index > lastVisible;
              const py = collapsed ? "py-0" : "py-2";
              return (
                <tr
                  key={m.id}
                  inert={collapsed}
                  aria-hidden={collapsed || undefined}
                  className={index < lastVisible ? "border-b" : undefined}
                >
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{formatDate(m.measuredAt)}</ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{formatNumber(m.weightKg)} kg</ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{formatNumber(m.smmKg)} kg</ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{formatNumber(m.bodyFatPercent)} %</ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{formatNumber(m.bmi)}</ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{m.visceralFatLevel}</ShowMoreCell>
                  </td>
                  <td className={`${py} pr-4 whitespace-nowrap tabular-nums`}>
                    <ShowMoreCell collapsed={collapsed}>{computeFormScore(profile, m)?.total ?? "—"}</ShowMoreCell>
                  </td>
                  <td className={`${py} pl-4 text-right whitespace-nowrap`}>
                    <ShowMoreCell collapsed={collapsed}>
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
