import { createClient } from "@/lib/supabase/server";

export async function getClientAssignments(clientId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `id, status,
       priceCents:price_cents,
       currency,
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
        modeOverride: string | null;
        paidAt: string | null;
        serviceType: { name: string; category: string; defaultMode: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .map((assignment) => ({
      id: assignment.id,
      status: assignment.status,
      priceCents: assignment.priceCents,
      currency: assignment.currency,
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
   assignment:client_service_assignments ( priceCents:price_cents, currency )`;

type ClientEventRow = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  clientMessage: string | null;
  serviceType: { name: string; category: string } | null;
  assignment: { priceCents: number | null; currency: string } | null;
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

function monthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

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

  const now = new Date();
  const thisMonthKey = monthKey(now);
  const lastMonthKey = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));

  const trainingThisMonth = trainingEvents.filter(
    (e) => monthKey(new Date(e.startsAt)) === thisMonthKey
  ).length;
  const trainingLastMonth = trainingEvents.filter(
    (e) => monthKey(new Date(e.startsAt)) === lastMonthKey
  ).length;

  return {
    daysSinceStart,
    totalCompleted: events.length,
    trainingCompleted: trainingEvents.length,
    trainingThisMonth,
    // vs the same count last month — gives the hero card's monthly stat an
    // honest sense of direction without inventing a per-client target that
    // doesn't exist anywhere in the data model.
    trainingMonthDelta: trainingThisMonth - trainingLastMonth,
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
