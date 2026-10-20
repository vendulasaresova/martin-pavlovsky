import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { ChevronDownIcon, Lock } from "lucide-react";

import { AddInbodyMeasurementDialog } from "@/components/client/add-inbody-measurement-dialog";
import { AddMeasurementDialog } from "@/components/client/add-measurement-dialog";
import { Table } from "@/components/client/data-table";
import { ChartCard } from "@/components/chart-card";
import { InbodyCompositionChart } from "@/components/inbody-composition-chart";
import { InbodyRadarChart } from "@/components/inbody-radar-chart";
import { InbodyDetailDialog } from "@/components/inbody-detail-dialog";
import { InbodyScoreCard } from "@/components/inbody-score-card";
import { WeightProgressChart } from "@/components/measurement-chart";
import { SingleMetricTrendChart } from "@/components/single-metric-trend-chart";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import { getClientMeasurements } from "@/lib/db/queries/measurements";
import { computeFormScore } from "@/lib/form-score";

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

function formatDate(dateString: string) {
  return format(new Date(`${dateString}T00:00:00`), "d. M. yyyy", { locale: cs });
}

function formatNumber(n: number) {
  return n.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

type HistoryRow = { key: string; cells: React.ReactNode[] };

// Same "show a few, rest behind a collapsible" pattern as the admin client
// page's Budoucí/Absolvované tréninky sections — a client with months of
// měření shouldn't load a long table up front.
const VISIBLE_HISTORY_LIMIT = 3;

// Vážení and InBody as two tables, same split (and same columns) as the
// admin's client detail: an InBody row carries body composition a plain
// weigh-in doesn't have, so one shared table would be half empty cells.
function HistorySection({
  title,
  columns,
  rows,
  emptyText,
}: {
  title: string;
  columns: string[];
  rows: HistoryRow[];
  emptyText: string;
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <Card elevated>
          <CardContent>
            <Table columns={columns} rows={rows.slice(0, VISIBLE_HISTORY_LIMIT)} />
            {rows.length > VISIBLE_HISTORY_LIMIT && (
              // Panel before Trigger — see the note in
              // training-schedule-sections.tsx — keeps the older rows
              // flowing right under the visible ones instead of the
              // toggle splitting the table in two.
              <Collapsible className="mt-2 flex flex-col gap-2">
                <CollapsiblePanel>
                  <Table
                    columns={columns}
                    rows={rows.slice(VISIBLE_HISTORY_LIMIT)}
                    showHeader={false}
                  />
                </CollapsiblePanel>
                <CollapsibleTrigger className="group flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground">
                  Zobrazit starší ({rows.length - VISIBLE_HISTORY_LIMIT})
                  <ChevronDownIcon className="size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
                </CollapsibleTrigger>
              </Collapsible>
            )}
          </CardContent>
        </Card>
      )}
    </section>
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
  // Only what Skóre formy needs, not the whole anamnesis, for client components.
  const formScoreProfile = anamnesis
    ? { sex: anamnesis.sex, birthDate: anamnesis.birthDate }
    : null;
  // Newest first: the charts read chronologically, the tables as a log.
  const weightRows: HistoryRow[] = [...measurements].reverse().map((m) => ({
    key: m.id,
    cells: [formatDate(m.measuredAt), `${formatWeight(m.weightKg)} kg`, m.note ?? "—"],
  }));
  const inbodyRows: HistoryRow[] = [...inbodyMeasurements].reverse().map((m) => ({
    key: m.id,
    cells: [
      formatDate(m.measuredAt),
      `${formatWeight(m.weightKg)} kg`,
      `${formatNumber(m.smmKg)} kg`,
      `${formatNumber(m.bodyFatPercent)} %`,
      formatNumber(m.bmi),
      m.visceralFatLevel,
      computeFormScore(formScoreProfile, m)?.total ?? "—",
      // inbodyMeasurements is ascending: the previous scan is the one right
      // before this one, the first is index 0.
      <InbodyDetailDialog
        key="detail"
        measurement={m}
        previous={inbodyMeasurements[inbodyMeasurements.indexOf(m) - 1] ?? null}
        first={inbodyMeasurements[0] ?? null}
        profile={formScoreProfile}
      />,
    ],
  }));
  const targetWeightKg = anamnesis?.targetWeightKg ?? null;

  const baselineInbody = inbodyMeasurements[0] ?? null;
  const latestInbody = inbodyMeasurements[inbodyMeasurements.length - 1] ?? null;
  const inbodyUnlocked = baselineInbody !== null && latestInbody !== null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-6 sm:py-10">
      <div className="flex flex-col gap-4">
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
            <ChartCard title="Srovnání InBody měření" interactive>
              <InbodyRadarChart
                measurements={inbodyMeasurements}
                sex={anamnesis?.sex ?? null}
                birthDate={anamnesis?.birthDate ?? null}
              />
            </ChartCard>
            <InbodyScoreCard
              measurements={inbodyMeasurements}
              baseline={baselineInbody}
              latest={latestInbody}
              profile={formScoreProfile}
            />
          </div>

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <ChartCard title="Hmotnost">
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
            <ChartCard title="FFM">
              <SingleMetricTrendChart
                data={inbodyMeasurements.map((m) => ({
                  measuredAt: m.measuredAt,
                  value: m.weightKg - m.fatMassKg,
                }))}
                unit="kg"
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
          <ChartCard title="Hmotnost">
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

      <HistorySection
        title="Historie vážení"
        columns={["Datum", "Hmotnost", "Poznámka"]}
        rows={weightRows}
        emptyText="Zatím žádné vážení."
      />

      <HistorySection
        title="Historie InBody"
        columns={["Datum", "Hmotnost", "Svalová hmota", "Tuk", "BMI", "Viscerální tuk", "Skóre formy", ""]}
        rows={inbodyRows}
        emptyText="Zatím žádné InBody měření."
      />
    </div>
  );
}
