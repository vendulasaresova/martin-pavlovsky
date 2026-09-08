import { format } from "date-fns";
import { cs } from "date-fns/locale";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

import { AddInbodyMeasurementDialog } from "@/components/client/add-inbody-measurement-dialog";
import { AddMeasurementDialog } from "@/components/client/add-measurement-dialog";
import { ChartCard } from "@/components/chart-card";
import { InbodyCompositionChart } from "@/components/inbody-composition-chart";
import { InbodyRadarChart } from "@/components/inbody-radar-chart";
import { InbodyScoreCard } from "@/components/inbody-score-card";
import { WeightProgressChart } from "@/components/measurement-chart";
import { SingleMetricTrendChart } from "@/components/single-metric-trend-chart";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import { getClientMeasurements, type ClientMeasurement } from "@/lib/db/queries/measurements";

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

function formatDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M. yyyy", { locale: cs });
}

function MeasurementRow({ measurement }: { measurement: ClientMeasurement }) {
  return (
    <Card className="rounded-2xl">
      <CardContent className="flex items-center justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground">
            {formatWeight(measurement.weightKg)} kg
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDate(measurement.measuredAt)}
          </span>
        </div>
        {measurement.note && (
          <span className="max-w-[60%] text-right text-sm text-muted-foreground">
            {measurement.note}
          </span>
        )}
      </CardContent>
    </Card>
  );
}

export default async function ClientMereniPage({
  searchParams,
}: PageProps<"/client/mereni">) {
  const { error } = await searchParams;
  const client = await getCurrentClient();
  const [measurements, inbodyMeasurements, anamnesis] = await Promise.all([
    getClientMeasurements(client.id),
    getClientInbodyMeasurements(client.id),
    getMyAnamnesis(client.id),
  ]);
  const rows = [...measurements].reverse();
  const targetWeightKg = anamnesis?.targetWeightKg ?? null;

  const baselineInbody = inbodyMeasurements[0] ?? null;
  const latestInbody = inbodyMeasurements[inbodyMeasurements.length - 1] ?? null;
  const inbodyUnlocked = baselineInbody !== null && latestInbody !== null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-6 sm:py-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/client"
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Přehled
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Měření
          </h1>
          <div className="flex flex-wrap gap-2">
            <AddMeasurementDialog />
            <AddInbodyMeasurementDialog />
          </div>
        </div>
      </div>

      {typeof error === "string" && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {inbodyUnlocked && latestInbody && baselineInbody ? (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title="Srovnání">
              <InbodyRadarChart measurements={inbodyMeasurements} />
            </ChartCard>
            <InbodyScoreCard
              measurements={inbodyMeasurements}
              baseline={baselineInbody}
              latest={latestInbody}
            />
          </div>

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Váha">
              <WeightProgressChart measurements={measurements} targetWeightKg={targetWeightKg} />
            </ChartCard>
            <ChartCard title="Tělesné složení">
              <InbodyCompositionChart measurements={inbodyMeasurements} />
            </ChartCard>
            <ChartCard title="Podíl tuku">
              <SingleMetricTrendChart
                data={inbodyMeasurements.map((m) => ({ measuredAt: m.measuredAt, value: m.bodyFatPercent }))}
                unit="%"
                deltaLabel="od prvního měření"
              />
            </ChartCard>
            <ChartCard title="InBody skóre">
              <SingleMetricTrendChart
                data={inbodyMeasurements.map((m) => ({ measuredAt: m.measuredAt, value: m.inbodyScore }))}
                decimals={0}
                deltaLabel="od prvního měření"
              />
            </ChartCard>
            <ChartCard title="BMI">
              <SingleMetricTrendChart
                data={inbodyMeasurements.map((m) => ({ measuredAt: m.measuredAt, value: m.bmi }))}
                deltaLabel="od prvního měření"
              />
            </ChartCard>
            <ChartCard title="Viscerální tuk">
              <SingleMetricTrendChart
                data={inbodyMeasurements.map((m) => ({ measuredAt: m.measuredAt, value: m.visceralFatLevel }))}
                decimals={0}
                deltaLabel="od prvního měření"
              />
            </ChartCard>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <ChartCard title="Váha">
            <WeightProgressChart measurements={measurements} />
          </ChartCard>
          <Card className="rounded-2xl border-dashed">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <Lock className="size-5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                InBody grafy se odemknou po prvním InBody měření.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Historie
        </h2>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Zatím žádná měření.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {rows.map((measurement) => (
              <MeasurementRow key={measurement.id} measurement={measurement} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
