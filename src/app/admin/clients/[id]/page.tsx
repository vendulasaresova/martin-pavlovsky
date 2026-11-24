import { Fragment } from "react";
import { differenceInYears } from "date-fns";
import { notFound } from "next/navigation";
import { Link2 } from "lucide-react";

import {
  toggleAssignmentPaid,
  updateAssignmentStatus,
} from "@/app/admin/clients/actions";
import { AddAssignmentDialog } from "@/components/admin/add-assignment-dialog";
import { AssignmentRow } from "@/components/admin/assignment-row";
import { NutritionPlanCard } from "@/components/admin/nutrition-plan-card";
import { AddMeasurementDialog } from "@/components/admin/add-measurement-dialog";
import { AddNutritionPlanDialog } from "@/components/admin/add-nutrition-plan-dialog";
import { TrainingPlansSection } from "@/components/admin/training-plans-section";
import { TrainingWorkspace } from "@/components/admin/training-workspace";
import { CancelPaymentDialog } from "@/components/admin/cancel-payment-dialog";
import { ClientMeetingsPanel } from "@/components/admin/client-meetings-panel";
import { ClientDetailTabs } from "@/components/admin/client-detail-tabs";
import { ClientNotesCard } from "@/components/admin/client-notes-card";
import { DeleteClientDialog } from "@/components/admin/delete-client-dialog";
import { EditClientDialog } from "@/components/admin/edit-client-dialog";
import { ErrorBanner } from "@/components/admin/error-banner";
import { FormSelect } from "@/design-system/molecules/form-select";
import { InbodyMeasurementsTable } from "@/components/admin/inbody-measurements-table";
import { IntakeSummaryCard } from "@/components/admin/intake-summary-card";
import { InviteClientButton } from "@/components/admin/invite-client-button";
import type { MacroCalculatorPrefill } from "@/components/admin/macro-calculator";
import { MeasurementsTable } from "@/components/admin/measurements-table";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { ChartCard } from "@/design-system/organisms/chart-card";
import { InbodyCompositionChart } from "@/components/inbody-composition-chart";
import { InbodyRadarChart } from "@/components/inbody-radar-chart";
import { InbodyScoreCard } from "@/components/inbody-score-card";
import { WeightProgressChart } from "@/components/measurement-chart";
import { SingleMetricTrendChart } from "@/components/single-metric-trend-chart";
import { Badge } from "@/design-system/atoms/badge";
import { Button } from "@/design-system/atoms/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/design-system/molecules/card";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/design-system/molecules/collapsible";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getClientAnamnesis } from "@/lib/db/queries/anamnesis";
import {
  getClientStats,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import { getClientWithAssignments } from "@/lib/db/queries/clients";
import {
  type ClientMeetingEvent,
  getClientMeetingEvents,
} from "@/lib/db/queries/meetings";
import { getClientInbodyMeasurements } from "@/lib/db/queries/inbody";
import { getClientMeasurements } from "@/lib/db/queries/measurements";
import { getNutritionPlanSummariesByAssignment } from "@/lib/db/queries/nutrition";
import {
  getLatestPaymentsByAssignment,
  PAYMENT_STATUS_LABEL,
} from "@/lib/db/queries/payments";
import {
  getLoggedTrainingPlanIds,
  getTrainingPlansForAssignments,
} from "@/lib/db/queries/training";
import { formatCzechDayMonth, formatCzechTime } from "@/lib/date";
import { orderPaymentState, type OrderPaymentState } from "@/lib/order-payment";
import { formatGoalProgress } from "@/lib/goal";
import { formatValidity } from "@/lib/packages";
import { createClient } from "@/lib/supabase/server";
import { DisclosureButton } from "@/design-system/atoms/disclosure-button";
import { LinkButton } from "@/design-system/atoms/link-button";
import { PageHeader } from "@/design-system/layout/page-header";
import { SectionHeader } from "@/design-system/molecules/section-header";
import { Stat, StatGroup } from "@/design-system/molecules/stat";
import { formatPrice } from "@/lib/price";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { PageContainer } from "@/design-system/layout/page-container";

// Odehraná setkání = nezrušená, jejichž čas už proběhl. Budoucí se nepočítají.
function AssignmentCount({
  assignmentId,
  units,
  validUntil,
  meetings,
}: {
  assignmentId: string;
  units: number | null;
  validUntil: string | null;
  meetings: ClientMeetingEvent[];
}) {
  const now = new Date();
  const done = meetings.filter(
    (m) => m.assignmentId === assignmentId && m.status !== "cancelled" && m.endsAt < now
  ).length;
  const validity = validUntil ? formatValidity(validUntil) : null;
  if (units) {
    return (
      <span className="text-sm text-muted-foreground">
        {done} / {units} absolvováno
        {validity && (
          <span className={validity.expired ? "text-destructive" : undefined}>
            {" · "}
            {validity.label}
          </span>
        )}
      </span>
    );
  }
  if (done > 0) {
    return <span className="text-sm text-muted-foreground">{done} absolvováno</span>;
  }
  return null;
}

const STATUS_OPTIONS = [
  { value: "active", label: "aktivní" },
  { value: "paused", label: "pozastaveno" },
  { value: "ended", label: "ukončeno" },
];

const TAB_VALUES = [
  "prehled",
  "vyziva",
  "trenink",
  "mereni",
  "setkani",
  "objednavky",
  "nastaveni",
] as const;

function isTabValue(value: unknown): value is (typeof TAB_VALUES)[number] {
  return (
    typeof value === "string" &&
    (TAB_VALUES as readonly string[]).includes(value)
  );
}

export default async function ClientDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/clients/[id]">) {
  const { id } = await params;
  const { tab, view } = await searchParams;
  const provider = await getCurrentProvider();
  const initialTab = isTabValue(tab) ? tab : "prehled";

  const result = await getClientWithAssignments(id, provider.id);
  if (!result) notFound();
  const { client, assignments } = result;

  const assignmentIds = assignments.map((a) => a.id);
  const [
    measurements,
    inbodyMeasurements,
    stats,
    upcomingEvents,
    nutritionPlanSummaries,
    trainingPlansByAssignment,
    latestPayments,
    anamnesis,
    meetings,
  ] = await Promise.all([
    getClientMeasurements(client.id),
    getClientInbodyMeasurements(client.id),
    getClientStats(client.id),
    getUpcomingEventsForClient(client.id),
    getNutritionPlanSummariesByAssignment(assignmentIds),
    getTrainingPlansForAssignments(assignmentIds),
    getLatestPaymentsByAssignment(assignmentIds),
    getClientAnamnesis(client.id),
    getClientMeetingEvents(client.id),
  ]);
  const nextEvent = upcomingEvents[0] ?? null;
  // "Čeká na platbu" per objednávka, by the same rule as the dashboard and
  // the Platby page (lib/order-payment.ts): a termín booked in the client
  // zone is paid through its objednávka here.
  const paymentStateById = new Map(
    assignments.map((a) => [
      a.id,
      orderPaymentState(
        a,
        meetings
          .filter((m) => m.assignmentId === a.id)
          .map((m) => ({
            id: m.id,
            startsAt: m.startsAt.toISOString(),
            status: m.status,
            depositAmountCents: m.depositAmountCents,
            cashRemainderCents: m.cashRemainderCents,
          }))
      ),
    ])
  );
  const activeCount = assignments.filter((a) => a.status === "active").length;
  const targetWeightKg = anamnesis?.targetWeightKg ?? null;
  // Only what Skóre formy needs, not the whole anamnesis, for client components.
  const formScoreProfile = anamnesis
    ? { sex: anamnesis.sex, birthDate: anamnesis.birthDate }
    : null;
  const latestWeightKg = measurements.at(-1)?.weightKg ?? null;
  const goalProgress = formatGoalProgress(
    anamnesis?.primaryGoal ?? null,
    targetWeightKg,
    latestWeightKg
  );

  const supabase = await createClient();
  const { data: allServices } = await supabase
    .from("service_types")
    .select(
      "id, name, priceCents:price_cents, category, defaultMode:default_mode"
    )
    .order("name");
  const assignedServiceIds = new Set(assignments.map((a) => a.serviceTypeId));
  const availableServices = (allServices ?? []).filter(
    (s) => !assignedServiceIds.has(s.id)
  );
  const nutritionPlanService =
    (allServices ?? []).find(
      (s) => s.category === "vyziva" && s.defaultMode === "cyclic"
    ) ?? null;

  const latestInbodyForPrefill = inbodyMeasurements.at(-1) ?? null;
  const macroPrefill: MacroCalculatorPrefill | null = anamnesis
    ? {
        weightKg: anamnesis.currentWeightKg,
        heightCm: anamnesis.heightCm,
        age: anamnesis.birthDate
          ? differenceInYears(new Date(), new Date(anamnesis.birthDate))
          : null,
        sex: anamnesis.sex,
        ffmKg: latestInbodyForPrefill
          ? latestInbodyForPrefill.weightKg - latestInbodyForPrefill.fatMassKg
          : null,
      }
    : null;

  // Only the cyclic nutrition-plan service, not the one-off vyziva
  // consultations (vstupní/kontrolní konzultace) — those live in the
  // Setkání tab now, and never carry a plan of their own.
  const vyzivaAssignments = assignments.filter(
    (a) =>
      a.serviceCategory === "vyziva" &&
      (a.modeOverride ?? a.defaultMode) === "cyclic"
  );
  const treninkAssignments = assignments.filter(
    (a) => a.serviceCategory === "trenink"
  );

  // Plans are a shared pool per client, not scoped to which specific paid
  // service funded them (Martin's call, 2026-10 — admin shouldn't have to
  // decide "does this rutina belong under Osobní trénink or Tréninkový
  // plán", every plan a client has is just available). One flat list
  // across every trenink assignment, same flattening trainingCopySources
  // below already does for the "copy from an existing plan" picker.
  const allTrainingPlans = treninkAssignments.flatMap(
    (a) => trainingPlansByAssignment.get(a.id) ?? []
  );
  // New plans go under the cyclic assignment (Tréninkový plán, the actual
  // written-plan product) when the client has one — falls back to
  // whichever trenink assignment they do have (Osobní trénink) otherwise.
  // Only read when treninkAssignments isn't empty (trenink below guards on
  // that), so the fallback always has something to land on.
  const trainingPlanTargetAssignment =
    treninkAssignments.find((a) => (a.modeOverride ?? a.defaultMode) === "cyclic") ??
    treninkAssignments[0];

  const prehled = (
    <>
      <Card>
        <CardContent>
          <StatGroup className="items-center">
            <Stat value={stats.daysSinceStart ?? "—"} label="dní klientem" />
            <Stat value={activeCount} label="aktivních služeb" />
            <Stat value={stats.totalCompleted} label="absolvováno celkem" />
            <div className="flex min-w-48 flex-1 flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                Nadcházející termín
              </span>
              {nextEvent ? (
                <span className="text-sm font-medium">
                  {formatCzechDayMonth(nextEvent.startsAt)},{" "}
                  {formatCzechTime(nextEvent.startsAt)}
                  {nextEvent.serviceName ? ` · ${nextEvent.serviceName}` : ""}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Žádný naplánovaný
                </span>
              )}
            </div>
          </StatGroup>
        </CardContent>
      </Card>

      <ClientNotesCard clientId={client.id} notes={client.notes} />

      <IntakeSummaryCard clientId={client.id} anamnesis={anamnesis} />

      {inbodyMeasurements.length > 0 && (
        <div className="flex flex-col gap-4">
          <SectionHeader
            title="InBody"
            link={{ href: `/admin/clients/${client.id}?tab=mereni`, label: "Všechna měření" }}
          />
          <Card>
            <CardContent>
              <InbodyRadarChart
                measurements={inbodyMeasurements}
                sex={anamnesis?.sex ?? null}
                birthDate={anamnesis?.birthDate ?? null}
                showLegend={false}
              />
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h2">Služby</h2>
          {availableServices.length > 0 && (
            <AddAssignmentDialog clientId={client.id} services={availableServices} />
          )}
        </div>

        {assignments.length === 0 && (
          <p className="text-muted-foreground">Zatím žádná služba.</p>
        )}

        {assignments.length > 0 && (
          <Card>
            <CardContent className="flex flex-col divide-y">
              {assignments.map((assignment) => {
                const price = formatPrice(assignment.priceCents, assignment.currency);
                const latestPayment = latestPayments.get(assignment.id);
                const paymentState = paymentStateById.get(assignment.id)!;

                return (
                  <AssignmentRow
                    key={assignment.id}
                    // Keyed: these elements are built inside the map on the server and
                    // passed to a client component, where React checks them as list children.
                    title={
                      <Fragment key="title">
                        <span className="font-medium">{assignment.serviceName}</span>
                        <AssignmentCount
                          assignmentId={assignment.id}
                          units={assignment.units}
                          validUntil={assignment.validUntil}
                          meetings={meetings}
                        />
                      </Fragment>
                    }
                    status={
                      <form key="status" action={updateAssignmentStatus.bind(null, assignment.id)}>
                        <FormSelect
                          name="status"
                          defaultValue={assignment.status}
                          placeholder="Stav"
                          options={STATUS_OPTIONS}
                          autoSubmit
                        />
                      </form>
                    }
                    details={
                      <Fragment key="details">
                        <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                          {paymentState.kind === "paid" && assignment.paidAt ? (
                            <span className="text-foreground">
                              Zaplaceno {formatCzechDayMonth(new Date(assignment.paidAt))}
                            </span>
                          ) : paymentState.kind === "free" ? (
                            <span>Zdarma</span>
                          ) : paymentState.kind === "bundled" ? (
                            // linked_order_id's companion row (plán+konzultace
                            // bundle, create_public_order) — nothing owed on
                            // this one, settles automatically with the plán.
                            <span>Součást balíčku</span>
                          ) : paymentState.kind === "cancelled" ? (
                            <span>Termín zrušen</span>
                          ) : (
                            <span>Čeká na platbu</span>
                          )}
                          {price && <span>· {price}</span>}
                          {latestPayment && latestPayment.status !== "succeeded" && (
                            <span>· {PAYMENT_STATUS_LABEL[latestPayment.status]}</span>
                          )}
                        </div>
                        {assignment.paidAt ? (
                          <form
                            action={toggleAssignmentPaid.bind(null, assignment.id, false)}
                          >
                            <Button type="submit" size="sm" variant="secondary">
                              Zrušit zaplacení
                            </Button>
                          </form>
                        ) : paymentState.kind === "awaiting" ? (
                          <RecordPaymentDialog
                            assignmentId={assignment.id}
                            defaultAmountKc={paymentState.amountCents / 100}
                          />
                        ) : null}
                      </Fragment>
                    }
                  />
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );

  const awaitingPayment = [...paymentStateById.values()].filter(
    (state): state is Extract<OrderPaymentState, { kind: "awaiting" }> => state.kind === "awaiting"
  );
  const unpaidTotalCents = awaitingPayment.reduce((sum, state) => sum + state.amountCents, 0);

  const objednavky = (
    <>
      {assignments.length === 0 ? (
        <p className="text-muted-foreground">Klient nemá žádnou službu.</p>
      ) : (
        <>
          {awaitingPayment.length > 0 && (
            <Card>
              <CardContent>
          <StatGroup className="items-center">
                  <Stat
                    value={formatPrice(unpaidTotalCents, "CZK")}
                    label={`čeká na platbu · ${awaitingPayment.length} ${awaitingPayment.length === 1 ? "objednávka" : awaitingPayment.length <= 4 ? "objednávky" : "objednávek"}`}
                  />
          </StatGroup>
        </CardContent>
            </Card>
          )}
          <div className="flex flex-col gap-2">
            {assignments.map((assignment) => {
              const price = formatPrice(assignment.priceCents, assignment.currency);
              const latestPayment = latestPayments.get(assignment.id);
              const paymentState = paymentStateById.get(assignment.id)!;
              const booking = paymentState.kind === "awaiting" ? paymentState.booking : null;
              const bookingStartsAt = booking ? new Date(booking.startsAt) : null;
              return (
                <Card key={assignment.id}>
                  <CardContent className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{assignment.serviceName}</span>
                          {paymentState.kind === "paid" ? (
                            <StatusBadge status="paid">Zaplaceno</StatusBadge>
                          ) : paymentState.kind === "free" ? (
                            <Badge variant="outline">Zdarma</Badge>
                          ) : paymentState.kind === "bundled" ? (
                            <Badge variant="outline">Součást balíčku</Badge>
                          ) : paymentState.kind === "cancelled" ? (
                            <StatusBadge status="cancelled">Termín zrušen</StatusBadge>
                          ) : (
                            <StatusBadge status="pending" />
                          )}
                        </div>
                        {price && (
                          <span className="text-sm text-muted-foreground">
                            {bookingStartsAt &&
                              `Termín ${formatCzechDayMonth(bookingStartsAt)}, ${formatCzechTime(bookingStartsAt)} · `}
                            {booking?.cashRemainderCents != null
                              ? `záloha ${formatPrice(paymentState.kind === "awaiting" ? paymentState.amountCents : 0, assignment.currency)} · doplatek ${formatPrice(booking.cashRemainderCents, assignment.currency)} hotově`
                              : price}
                          </span>
                        )}
                      </div>
                      {assignment.paidAt ? (
                        <CancelPaymentDialog
                          assignmentId={assignment.id}
                          paymentSummary={
                            latestPayment
                              ? `${formatPrice(latestPayment.amountCents, latestPayment.currency)} · ${formatCzechDayMonth(new Date(latestPayment.createdAt))}`
                              : undefined
                          }
                        />
                      ) : paymentState.kind === "awaiting" ? (
                        <RecordPaymentDialog
                          assignmentId={assignment.id}
                          defaultAmountKc={paymentState.amountCents / 100}
                        />
                      ) : null}
                    </div>
                    {latestPayment && (
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(latestPayment.amountCents, latestPayment.currency)} ·{" "}
                        {formatCzechDayMonth(new Date(latestPayment.createdAt))} ·{" "}
                        {PAYMENT_STATUS_LABEL[latestPayment.status]}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );

  const vyziva = (
    <>
      {vyzivaAssignments.length === 0 &&
        (nutritionPlanService ? (
          <Card>
            <CardHeader>
              <CardTitle>{nutritionPlanService.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <AddNutritionPlanDialog
                target={{
                  type: "client",
                  clientId: client.id,
                  serviceTypeId: nutritionPlanService.id,
                }}
                macroPrefill={macroPrefill}
                // This creates the assignment fresh right alongside the
                // plan — there's no existing paid/unpaid state to check,
                // it's unpaid by definition until it's confirmed.
                paid={false}
              />
            </CardContent>
          </Card>
        ) : (
          <p className="text-muted-foreground">Klient nemá výživový plán.</p>
        ))}
      {vyzivaAssignments.map((assignment) => {
        const plans = nutritionPlanSummaries.get(assignment.id) ?? [];

        if (plans.length === 0) {
          return (
            <Card key={assignment.id}>
              <CardHeader>
                <CardTitle>{assignment.serviceName}</CardTitle>
              </CardHeader>
              <CardContent>
                <AddNutritionPlanDialog
                  target={{ type: "assignment", assignmentId: assignment.id }}
                  macroPrefill={macroPrefill}
                  paid={assignment.paidAt != null}
                />
              </CardContent>
            </Card>
          );
        }

        const activePlans = plans.filter((p) => p.status === "active");
        const archivedPlans = plans.filter((p) => p.status === "archived");

        return (
          <div key={assignment.id} className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-h4 text-muted-foreground">
                {assignment.serviceName}
              </h3>
              <AddNutritionPlanDialog
                target={{ type: "assignment", assignmentId: assignment.id }}
                macroPrefill={macroPrefill}
                paid={assignment.paidAt != null}
              />
            </div>

            {activePlans.map((plan) => (
              <NutritionPlanCard
                key={plan.id}
                clientId={client.id}
                planId={plan.id}
                title={plan.title}
                status={plan.status}
                publishedAt={plan.publishedAt}
                planSummary={plan}
              />
            ))}

            {archivedPlans.length > 0 && (
              <Collapsible className="flex flex-col gap-2">
                <CollapsibleTrigger render={<DisclosureButton />}>
                  Starší plány ({archivedPlans.length})
                </CollapsibleTrigger>
                <CollapsiblePanel>
                  <div className="flex flex-col gap-2">
                    {archivedPlans.map((plan) => (
                      <NutritionPlanCard
                        key={plan.id}
                        clientId={client.id}
                        planId={plan.id}
                        title={plan.title}
                        status={plan.status}
                        publishedAt={plan.publishedAt}
                        planSummary={plan}
                      />
                    ))}
                  </div>
                </CollapsiblePanel>
              </Collapsible>
            )}
          </div>
        );
      })}
    </>
  );

  // What a booked training's content can be copied from: this client's own
  // trainings with content (newest first, so the latest is preselected)
  // and their plány. See TrainingContentSection.
  const withContent = meetings
    .filter((m) => m.trainingPlanId && m.status !== "cancelled")
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());
  const nowMs = new Date().getTime();
  const pastWithContent = withContent.filter((m) => m.startsAt.getTime() < nowMs);
  const trainingSource = (m: (typeof withContent)[number], badge: string | null) => ({
    planId: m.trainingPlanId!,
    kind: "training" as const,
    title: `Trénink ${formatCzechDayMonth(m.startsAt)}`,
    subtitle: m.trainingFocus,
    badge,
  });
  const trainingCopySources = [
    // Only past trainings (Martin: copying from a planned one is pointless),
    // newest on top — "poslední" is what's usually copied.
    ...pastWithContent.map((m, i) =>
      trainingSource(m, i === 0 ? "poslední" : i === 1 ? "předposlední" : null)
    ),
    ...treninkAssignments.flatMap((assignment) =>
      (trainingPlansByAssignment.get(assignment.id) ?? []).map((plan) => ({
        planId: plan.id,
        kind: "plan" as const,
        title: plan.title,
        subtitle: plan.focus,
        badge: null,
      }))
    ),
  ];

  // Booked osobní tréninky for the Trénink tab, each with its content (if
  // prepared) and, for past ones, whether the sets are logged yet.
  const trainingMeetings = meetings.filter(
    (m) => m.serviceCategory === "trenink" && m.status !== "cancelled"
  );
  const loggedPlanIds = await getLoggedTrainingPlanIds(
    trainingMeetings.flatMap((m) => (m.trainingPlanId ? [m.trainingPlanId] : []))
  );
  const trainingSessions = trainingMeetings.map((m) => ({
    eventId: m.id,
    startsAt: m.startsAt,
    endsAt: m.endsAt,
    trainingPlanId: m.trainingPlanId,
    trainingFocus: m.trainingFocus,
    logged: !!m.trainingPlanId && loggedPlanIds.has(m.trainingPlanId),
  }));

  const trenink =
    treninkAssignments.length === 0 ? (
      <p className="text-muted-foreground">Klient nemá žádnou tréninkovou službu.</p>
    ) : (
      <TrainingWorkspace
        clientId={client.id}
        initialView={view === "plany" ? "plany" : "treninky"}
        sessions={trainingSessions}
        sources={trainingCopySources}
        plansSection={
          <TrainingPlansSection
            clientId={client.id}
            assignmentId={trainingPlanTargetAssignment.id}
            plans={allTrainingPlans}
            paid={trainingPlanTargetAssignment.paidAt != null}
          />
        }
      />
    );

  const baselineInbody = inbodyMeasurements[0] ?? null;
  const latestInbody = inbodyMeasurements[inbodyMeasurements.length - 1] ?? null;
  const inbodyUnlocked = baselineInbody !== null && latestInbody !== null;

  const mereni = (
    <>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-h2">Měření</h2>
        <div className="flex flex-wrap gap-2">
          <AddMeasurementDialog clientId={client.id} />
        </div>
      </div>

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
              {goalProgress && (
                <p className="mt-2 text-xs text-muted-foreground">{goalProgress}</p>
              )}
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
        <ChartCard title="Hmotnost">
          <WeightProgressChart measurements={measurements} targetWeightKg={targetWeightKg} />
          {goalProgress && (
            <p className="mt-2 text-xs text-muted-foreground">{goalProgress}</p>
          )}
        </ChartCard>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historie vážení</CardTitle>
          <CardAction>
            <AddMeasurementDialog clientId={client.id} defaultKind="weight" compact />
          </CardAction>
        </CardHeader>
        <CardContent>
          <MeasurementsTable clientId={client.id} measurements={measurements} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historie InBody</CardTitle>
          <CardAction>
            <AddMeasurementDialog clientId={client.id} defaultKind="inbody" compact />
          </CardAction>
        </CardHeader>
        <CardContent>
          <InbodyMeasurementsTable
            clientId={client.id}
            measurements={inbodyMeasurements}
            profile={formScoreProfile}
          />
        </CardContent>
      </Card>
    </>
  );

  const setkani = (
    <ClientMeetingsPanel
      clientId={client.id}
      assignments={assignments.map((a) => ({
        assignmentId: a.id,
        serviceName: a.serviceName,
      }))}
      meetings={meetings}
    />
  );

  const nastaveni = (
    <Card>
      <CardHeader>
        <CardTitle>Data a soukromí</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Export všech dat klienta nebo trvalé smazání na jeho žádost.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <LinkButton
            href={`/admin/clients/${client.id}/export`}
            size="sm"
            variant="outline"
          >
            Stáhnout data (JSON)
          </LinkButton>
          <DeleteClientDialog clientId={client.id} clientName={client.name} />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <PageContainer>
      <PageHeader
        title={client.name}
        description={`${client.email}${client.phone ? ` · ${client.phone}` : ""}`}
        actions={
          <>
              <EditClientDialog
                client={{
                  id: client.id,
                  name: client.name,
                  email: client.email,
                  phone: client.phone,
                }}
              />
              <LinkButton
                href={`/admin/clients/${client.id}/anamneza`}
                size="sm"
                variant="outline"
              >
                Vstupní anamnéza
              </LinkButton>
              {client.authUserId ? (
                <Badge
                  variant="outline"
                  className="size-5 rounded-full p-0"
                  aria-label="Napojený na klientskou zónu"
                  title="Napojený na klientskou zónu"
                >
                  <Link2 />
                </Badge>
              ) : (
                <InviteClientButton
                  clientId={client.id}
                  clientName={client.name}
                  invitedAt={client.invitedAt}
                  salutation={client.salutation}
                />
              )}
          </>
        }
      />

      <ErrorBanner />

      <ClientDetailTabs
        initialTab={initialTab}
        prehled={prehled}
        vyziva={vyziva}
        trenink={trenink}
        mereni={mereni}
        setkani={setkani}
        objednavky={objednavky}
        nastaveni={nastaveni}
      />
    </PageContainer>
  );
}
