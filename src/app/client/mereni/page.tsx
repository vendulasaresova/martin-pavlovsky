import { format } from "date-fns";
import { cs } from "date-fns/locale";
import { ChartPie, Scale } from "lucide-react";

import { AddMeasurementDialog } from "@/components/client/add-measurement-dialog";
import { ChartCard } from "@/design-system/organisms/chart-card";
import { InbodyCompositionChart } from "@/components/inbody-composition-chart";
import { InbodyRadarChart } from "@/components/inbody-radar-chart";
import { InbodyDetailDialog } from "@/components/inbody-detail-dialog";
import { InbodyScoreCard } from "@/components/inbody-score-card";
import { WeightProgressChart } from "@/components/measurement-chart";
import { SingleMetricTrendChart } from "@/components/single-metric-trend-chart";
import { Card, CardContent } from "@/design-system/molecules/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import { getClientMeasurements } from "@/lib/db/queries/measurements";
import { computeFormScore } from "@/lib/form-score";
import { Alert } from "@/design-system/molecules/alert";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { PageHeader } from "@/design-system/layout/page-header";
import { DataTable } from "@/design-system/organisms/data-table";
import { PageContainer } from "@/design-system/layout/page-container";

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
  action,
}: {
  title: string;
  columns: string[];
  rows: HistoryRow[];
  emptyText: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-h2 text-foreground">{title}</h2>
        {action}
      </div>
      {rows.length === 0 ? (
        <EmptyState>{emptyText}</EmptyState>
      ) : (
        <Card>
          <CardContent>
            <DataTable
              columns={columns}
              rows={rows}
              initialVisible={VISIBLE_HISTORY_LIMIT}
              history
              caption={title}
            />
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
    <PageContainer>
      <PageHeader
        title="Měření"
        actions={
          <>
            <AddMeasurementDialog />
          </>
        }
      />

      {typeof error === "string" && (
        <Alert>
          {error}
        </Alert>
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
              <WeightProgressChart
                measurements={measurements}
                targetWeightKg={targetWeightKg}
                empty={
                  <EmptyState variant="placeholder" icon={<Scale strokeWidth={1.5} />} title="Tady uvidíš svou hmotnost">
                    Graf se ukáže po prvním vážení. Přidáš ho tlačítkem Přidat měření.
                  </EmptyState>
                }
              />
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ChartCard title="Hmotnost">
            <WeightProgressChart
              measurements={measurements}
                empty={
                  <EmptyState variant="placeholder" icon={<Scale strokeWidth={1.5} />} title="Tady uvidíš svou hmotnost">
                    Graf se ukáže po prvním vážení. Přidáš ho tlačítkem Přidat měření.
                  </EmptyState>
                }
            />
          </ChartCard>
          <ChartCard title="Tělesné složení">
            <EmptyState
              variant="placeholder"
              icon={<ChartPie strokeWidth={1.5} />}
              title="Tady uvidíš své tělesné složení"
            >
              Grafy tuku, svalů a skóre formy se ukážou po prvním InBody měření.
            </EmptyState>
          </ChartCard>
        </div>
      )}

      <HistorySection
        title="Historie vážení"
        columns={["Datum", "Hmotnost", "Poznámka"]}
        rows={weightRows}
        emptyText="Zatím žádné vážení."
        action={<AddMeasurementDialog defaultKind="weight" compact />}
      />

      <HistorySection
        title="Historie InBody"
        columns={["Datum", "Hmotnost", "Svalová hmota", "Tuk", "BMI", "Viscerální tuk", "Skóre formy", ""]}
        rows={inbodyRows}
        emptyText="Zatím žádné InBody měření."
        action={<AddMeasurementDialog defaultKind="inbody" compact />}
      />
    </PageContainer>
  );
}
