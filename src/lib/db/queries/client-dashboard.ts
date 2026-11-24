import { dateKeyLocal, getMondayOfWeek, shiftDateString } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";

export async function getClientAssignments(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `id, status,
       priceCents:price_cents,
       currency,
       units,
       validUntil:valid_until,
       modeOverride:mode_override,
       paidAt:paid_at,
       serviceType:service_types ( name, category, defaultMode:default_mode )`
    )
    .eq("client_id", clientId)
    .returns<
      {
        id: string;
        status: "active" | "paused" | "ended";
        priceCents: number | null;
        currency: string;
        units: number | null;
        validUntil: string | null;
        modeOverride: string | null;
        paidAt: string | null;
        serviceType: { name: string; category: string; defaultMode: string } | null;
      }[]
    >();

  if (error) throw error;

  // How much of a balíček is already spoken for — same "nezrušené
  // calendar_events na tuhle assignment" count the booking RPCs themselves
  // use to decide when a balíček is full (0084/0076 migrations), just read
  // here instead of recomputed in SQL. Only packages (units set) need this;
  // a cyclic assignment (units null) has nothing to exhaust.
  const packageIds = (data ?? []).filter((a) => a.units !== null).map((a) => a.id);
  const unitsUsedByAssignment = new Map<string, number>();
  if (packageIds.length > 0) {
    const { data: eventRows, error: eventsError } = await supabase
      .from("calendar_events")
      .select("assignmentId:assignment_id")
      .in("assignment_id", packageIds)
      .neq("status", "cancelled")
      .returns<{ assignmentId: string }[]>();
    if (eventsError) throw eventsError;
    for (const row of eventRows ?? []) {
      unitsUsedByAssignment.set(row.assignmentId, (unitsUsedByAssignment.get(row.assignmentId) ?? 0) + 1);
    }
  }

  return (data ?? [])
    .map((assignment) => ({
      id: assignment.id,
      status: assignment.status,
      priceCents: assignment.priceCents,
      currency: assignment.currency,
      units: assignment.units,
      unitsUsed: assignment.units !== null ? (unitsUsedByAssignment.get(assignment.id) ?? 0) : null,
      validUntil: assignment.validUntil,
      paidAt: assignment.paidAt,
      serviceName: assignment.serviceType?.name ?? "",
      serviceCategory: assignment.serviceType?.category ?? "",
      mode: assignment.modeOverride ?? assignment.serviceType?.defaultMode ?? "cyclic",
    }))
    .sort((a, b) => a.serviceName.localeCompare(b.serviceName, "cs"));
}

// `notes` on calendar_events is provider-private (see schema.ts) — deliberately
// not selected here even though RLS would technically allow it. `client_message`
// is the opposite (meant for the client), so it is selected. Price comes
// from the assignment, not service_types directly — client_service_assignments.
// priceCents is snapshotted at assignment creation (see schema.ts), so it
// stays what this client actually agreed to pay even if the catalog price
// changes later.
const EVENT_COLUMNS = `id, startsAt:starts_at, endsAt:ends_at, status,
   clientMessage:client_message,
   serviceType:service_types ( name, category ),
   assignment:client_service_assignments ( priceCents:price_cents, currency ),
   depositAmountCents:deposit_amount_cents, paidAt:paid_at,
   trainingPlanId:training_plan_id,
   trainingPlan:training_plans!calendar_events_training_plan_id_fkey ( title, focus )`;

type ClientEventRow = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  clientMessage: string | null;
  serviceType: { name: string; category: string } | null;
  assignment: { priceCents: number | null; currency: string } | null;
  depositAmountCents: number | null;
  paidAt: string | null;
  trainingPlanId: string | null;
  trainingPlan: { title: string; focus: string | null } | null;
};

function mapClientEvent(event: ClientEventRow) {
  return {
    id: event.id,
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
    status: event.status,
    clientMessage: event.clientMessage,
    serviceName: event.serviceType?.name ?? null,
    serviceCategory: event.serviceType?.category ?? null,
    priceCents: event.assignment?.priceCents ?? null,
    currency: event.assignment?.currency ?? null,
    // What cancelMyBooking itself would refund (client/actions.ts) — carried
    // along so EventRow's cancel-confirmation copy can preview it.
    depositAmountCents: event.depositAmountCents,
    paidAt: event.paidAt ? new Date(event.paidAt) : null,
    // A booked training's content (see calendarEvents.trainingPlanId):
    // its focus shows ahead of time, its logged sets in the diary.
    trainingPlanId: event.trainingPlanId,
    trainingFocus: event.trainingPlan?.focus ?? event.trainingPlan?.title ?? null,
  };
}

export async function getUpcomingEventsForClient(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(EVENT_COLUMNS)
    .eq("client_id", clientId)
    .gte("starts_at", new Date().toISOString())
    .neq("status", "cancelled")
    .order("starts_at", { ascending: true })
    .returns<ClientEventRow[]>();

  if (error) throw error;
  return (data ?? []).map(mapClientEvent);
}

export async function getPastEventsForClient(clientId: string, limit = 10) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(EVENT_COLUMNS)
    .eq("client_id", clientId)
    .lt("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: false })
    .limit(limit)
    .returns<ClientEventRow[]>();

  if (error) throw error;
  return (data ?? []).map(mapClientEvent);
}

// Every cancelled booking (past and future), newest first — Termíny shows
// them in their own "Zrušené" section so a client still sees what was
// called off instead of the booking silently disappearing.
export async function getCancelledEventsForClient(clientId: string, limit = 100) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(EVENT_COLUMNS)
    .eq("client_id", clientId)
    .eq("status", "cancelled")
    .order("starts_at", { ascending: false })
    .limit(limit)
    .returns<ClientEventRow[]>();

  if (error) throw error;
  return (data ?? []).map(mapClientEvent);
}

// The "Konzultace" step on the Výživa "připravuju" page
// (NutritionComingSoon): has the client already been to a Konzultace, and if
// not, is one booked? Matched by slug like getIntroConsultationService.
export async function getNutritionConsultationStatus(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select("startsAt:starts_at, serviceType:service_types!inner ( slug )")
    .eq("client_id", clientId)
    .eq("service_types.slug", "kontrolni-konzultace")
    .neq("status", "cancelled")
    .order("starts_at", { ascending: true })
    .returns<{ startsAt: string }[]>();

  if (error) throw error;
  const now = Date.now();
  const starts = (data ?? []).map((row) => new Date(row.startsAt));
  return {
    done: starts.some((date) => date.getTime() < now),
    upcoming: starts.find((date) => date.getTime() >= now) ?? null,
  };
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

// How many weeks the hero card's streak calendar shows.
const RECENT_WEEK_COUNT = 10;

export async function getClientStats(clientId: string) {
  const supabase = await createClient();

  const [{ data: firstAssignment }, { data: completedEvents, error }] =
    await Promise.all([
      supabase
        .from("client_service_assignments")
        .select("createdAt:created_at")
        .eq("client_id", clientId)
        .order("created_at", { ascending: true })
        .limit(1)
        .returns<{ createdAt: string }[]>(),
      supabase
        .from("calendar_events")
        .select("id, startsAt:starts_at, serviceType:service_types ( category )")
        .eq("client_id", clientId)
        .eq("status", "completed")
        .returns<
          {
            id: string;
            startsAt: string;
            serviceType: { category: string } | null;
          }[]
        >(),
    ]);

  if (error) throw error;

  const daysSinceStart = firstAssignment?.[0]
    ? Math.floor(
        (Date.now() - new Date(firstAssignment[0].createdAt).getTime()) /
          86_400_000
      )
    : null;

  const events = completedEvents ?? [];
  const trainingEvents = events.filter(
    (e) => e.serviceType?.category === "trenink"
  );

  // Powers the dashboard's "progress" line chart — cumulative completed
  // sessions over time (any category), so the line only ever climbs. Same
  // solid-line-plus-dashed-reference shape as WeightProgressChart, just
  // built from a running count instead of a measured value — the dashed
  // line there gets computed the same way (see ProgressLineChart), a
  // straight interpolation across the visible range.
  const sortedEvents = [...events].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt)
  );
  const progressSeries = sortedEvents.map((e, i) => ({
    date: dateKeyLocal(new Date(e.startsAt)),
    cumulative: i + 1,
  }));

  const now = new Date();
  const thisMonthKey = monthKey(now);
  const lastMonthKey = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));

  const trainingThisMonth = trainingEvents.filter(
    (e) => monthKey(new Date(e.startsAt)) === thisMonthKey
  ).length;
  const trainingLastMonth = trainingEvents.filter(
    (e) => monthKey(new Date(e.startsAt)) === lastMonthKey
  ).length;

  // Any completed session counts — trénink, výživa or masáž alike — so a
  // client who never does trénink (the category trainingThisMonth/
  // trainingCompleted are scoped to) still gets an honest streak instead of
  // a permanent zero. Weeks (Po–Ne), not days: sessions are typically
  // weekly at most, so a daily streak would reset constantly regardless of
  // how consistent someone actually is.
  const weeksWithActivity = new Set(
    events.map((e) => getMondayOfWeek(dateKeyLocal(new Date(e.startsAt))))
  );
  const currentWeekMonday = getMondayOfWeek();
  let weekCursor = currentWeekMonday;
  // This week not having a session yet doesn't break the streak — it's
  // still in progress, not missed — so counting starts from the most
  // recent week that already has one.
  if (!weeksWithActivity.has(weekCursor)) {
    weekCursor = shiftDateString(weekCursor, -7);
  }
  let currentStreakWeeks = 0;
  while (weeksWithActivity.has(weekCursor)) {
    currentStreakWeeks++;
    weekCursor = shiftDateString(weekCursor, -7);
  }

  // Powers the hero card's streak calendar — one dot per week, oldest to
  // newest, ending on the current week — so the streak number above it has
  // a visual history to back it up instead of standing alone.
  const weeklyActivity = Array.from({ length: RECENT_WEEK_COUNT }, (_, i) => {
    const weekStart = shiftDateString(
      currentWeekMonday,
      -(RECENT_WEEK_COUNT - 1 - i) * 7
    );
    return {
      weekStart,
      active: weeksWithActivity.has(weekStart),
      isCurrent: weekStart === currentWeekMonday,
    };
  });

  return {
    daysSinceStart,
    totalCompleted: events.length,
    trainingCompleted: trainingEvents.length,
    trainingThisMonth,
    // vs the same count last month — gives the hero card's monthly stat an
    // honest sense of direction without inventing a per-client target that
    // doesn't exist anywhere in the data model.
    trainingMonthDelta: trainingThisMonth - trainingLastMonth,
    currentStreakWeeks,
    weeklyActivity,
    progressSeries,
  };
}

// Most recent *completed* visit (not just "in the past" — a past event
// could still be booked/cancelled). Powers the dashboard's "Poslední
// návštěva" tile, a complement to the upcoming list rather than a repeat
// of it.
export async function getLastCompletedEventForClient(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(EVENT_COLUMNS)
    .eq("client_id", clientId)
    .eq("status", "completed")
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle()
    .returns<ClientEventRow | null>();

  if (error) throw error;
  if (!data) return null;

  const event = mapClientEvent(data);
  return {
    ...event,
    daysAgo: Math.floor((Date.now() - event.startsAt.getTime()) / 86_400_000),
  };
}
