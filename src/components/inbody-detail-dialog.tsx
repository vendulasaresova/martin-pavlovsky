"use client";

import { useState, useTransition } from "react";
import { FileText } from "lucide-react";

import { attachInbodyReport } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import type { ClientInbodyMeasurement } from "@/lib/db/queries/inbody";
import { computeFormScore, type FormScoreProfile } from "@/lib/form-score";
import { cn } from "@/lib/utils";

type Metric = {
  label: string;
  unit: string;
  decimals: number;
  value: (m: ClientInbodyMeasurement) => number;
  // Which direction counts as progress, for the green/red tint on the
  // change. Hmotnost and BMI have none: losing or gaining weight is good or
  // bad only relative to the client's goal.
  better?: "up" | "down";
};

const METRICS: Metric[] = [
  { label: "Hmotnost", unit: "kg", decimals: 1, value: (m) => m.weightKg },
  { label: "Svalová hmota", unit: "kg", decimals: 1, value: (m) => m.smmKg, better: "up" },
  { label: "Tuková hmota", unit: "kg", decimals: 1, value: (m) => m.fatMassKg, better: "down" },
  { label: "Tuk", unit: "%", decimals: 1, value: (m) => m.bodyFatPercent, better: "down" },
  { label: "BMI", unit: "", decimals: 1, value: (m) => m.bmi },
  { label: "Viscerální tuk", unit: "", decimals: 0, value: (m) => m.visceralFatLevel, better: "down" },
  { label: "Voda v těle", unit: "l", decimals: 1, value: (m) => m.totalBodyWaterL },
  { label: "InBody skóre", unit: "", decimals: 0, value: (m) => m.inbodyScore, better: "up" },
];

function formatValue(n: number, decimals: number, unit: string) {
  const text = n.toLocaleString("cs-CZ", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return unit ? `${text} ${unit}` : text;
}

function Change({ metric, from, to }: { metric: Metric; from: number; to: number }) {
  const diff = to - from;
  const rounded = Number(diff.toFixed(metric.decimals));
  if (rounded === 0) return <span className="text-muted-foreground">beze změny</span>;
  const good = metric.better ? (metric.better === "up") === rounded > 0 : null;
  return (
    <span
      className={cn(
        "tabular-nums",
        good === null && "text-foreground",
        good === true && "text-emerald-600 dark:text-emerald-400",
        good === false && "text-destructive"
      )}
    >
      {rounded > 0 ? "▲ +" : "▼ −"}
      {formatValue(Math.abs(rounded), metric.decimals, metric.unit)}
    </span>
  );
}

function formatDate(dateString: string) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("cs-CZ");
}

// One InBody scan in full: every stored value with its change since the
// previous scan and since the first one, the note, and the original
// printout. Shared by the admin's client detail and the client zone; only
// the admin gets the "Nahrát protokol" upload (pass `clientId`).
export function InbodyDetailDialog({
  measurement,
  previous,
  first,
  clientId,
  profile,
}: {
  measurement: ClientInbodyMeasurement;
  previous: ClientInbodyMeasurement | null;
  first: ClientInbodyMeasurement | null;
  clientId?: string;
  profile: FormScoreProfile | null;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const showFirst = first !== null && first.id !== previous?.id;
  // Skóre formy leads the table (it's the headline number elsewhere too);
  // only when the anamnesis has sex + birth date to compute it from.
  const formScoreMetric: Metric | null = computeFormScore(profile, measurement)
    ? {
        label: "Skóre formy",
        unit: "",
        decimals: 0,
        better: "up",
        value: (m) => computeFormScore(profile, m)?.total ?? 0,
      }
    : null;
  const metrics = formScoreMetric ? [formScoreMetric, ...METRICS] : METRICS;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" variant="ghost" size="sm" />}>
        Detail
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>InBody měření {formatDate(measurement.measuredAt)}</DialogTitle>
        </DialogHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium" />
                <th className="py-2 pr-3 text-right font-medium">Hodnota</th>
                {previous && (
                  <th className="py-2 pr-3 text-right font-medium">Od minulého</th>
                )}
                {showFirst && <th className="py-2 text-right font-medium">Od prvního</th>}
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric) => (
                <tr key={metric.label} className="border-b last:border-0">
                  <td className="py-2 pr-3 text-muted-foreground">{metric.label}</td>
                  <td className="py-2 pr-3 text-right font-medium tabular-nums whitespace-nowrap">
                    {formatValue(metric.value(measurement), metric.decimals, metric.unit)}
                  </td>
                  {previous && (
                    <td className="py-2 pr-3 text-right whitespace-nowrap">
                      <Change
                        metric={metric}
                        from={metric.value(previous)}
                        to={metric.value(measurement)}
                      />
                    </td>
                  )}
                  {showFirst && first && (
                    <td className="py-2 text-right whitespace-nowrap">
                      <Change
                        metric={metric}
                        from={metric.value(first)}
                        to={metric.value(measurement)}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!previous && (
          <p className="text-sm text-muted-foreground">
            První měření. Změny uvidíš od dalšího.
          </p>
        )}

        {measurement.note && (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Poznámka</span>
            <p className="text-sm">{measurement.note}</p>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t pt-4">
          {measurement.reportPath ? (
            <Button
              variant="outline"
              size="xl"
              nativeButton={false}
              render={
                <a
                  href={`/inbody-report/${measurement.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              <FileText className="size-4" />
              Zobrazit protokol z InBody
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">Protokol z InBody zatím není nahraný.</p>
          )}

          {clientId && (
            <form
              className="flex flex-col gap-2"
              action={(formData) =>
                startTransition(async () => {
                  const result = await attachInbodyReport(clientId, measurement.id, formData);
                  if (result.ok) {
                    toast.success("Protokol nahrán.");
                    setOpen(false);
                  } else {
                    toast.error(result.error);
                  }
                })
              }
            >
              <Input
                name="report"
                type="file"
                required
                accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
              />
              <Button type="submit" variant="outline" disabled={isPending}>
                {isPending
                  ? "Nahrávám…"
                  : measurement.reportPath
                    ? "Nahradit protokol"
                    : "Nahrát protokol"}
              </Button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
