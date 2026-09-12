"use client";

import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteInbodyMeasurement } from "@/app/admin/clients/actions";
import { DeleteIconButton } from "@/components/admin/training-plan-days-editor";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";

function formatDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M. yyyy", { locale: cs });
}

function formatNumber(n: number) {
  return n.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

export function InbodyMeasurementsTable({
  clientId,
  measurements,
}: {
  clientId: string;
  measurements: ClientInbodyMeasurement[];
}) {
  if (measurements.length === 0) {
    return <p className="text-sm text-muted-foreground">Zatím žádné InBody měření.</p>;
  }

  const rows = [...measurements].reverse();

  return (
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
            <th className="py-2 pr-4 font-medium">Skóre</th>
            <th className="py-2 pl-4" />
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id} className="border-b last:border-0">
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatDate(m.measuredAt)}</td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.weightKg)} kg</td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.smmKg)} kg</td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.bodyFatPercent)} %</td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{formatNumber(m.bmi)}</td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{m.visceralFatLevel}</td>
              <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{m.inbodyScore}</td>
              <td className="py-2 pl-4 text-right">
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
  );
}
