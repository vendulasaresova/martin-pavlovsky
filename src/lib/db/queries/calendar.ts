import { createClient } from "@/lib/supabase/server";

// Every calendar_event whose start falls in [start, end] — the shared base
// for both the week grid (getEventsForWeek) and the Přehled dashboard's
// rolling "next 7 days" window.
export async function getEventsInRange(
  providerId: string,
  start: Date,
  end: Date
) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id,
       startsAt:starts_at,
       endsAt:ends_at,
       status, notes,
       client:clients ( name ),
       serviceType:service_types ( name, priceCents:price_cents )`
    )
    .eq("provider_id", providerId)
    .gte("starts_at", start.toISOString())
    .lte("starts_at", end.toISOString())
    .order("starts_at", { ascending: true })
    .returns<
      {
        id: string;
        startsAt: string;
        endsAt: string;
        status: string;
        notes: string | null;
        client: { name: string } | null;
        serviceType: { name: string; priceCents: number } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? []).map((event) => ({
    id: event.id,
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
    status: event.status,
    notes: event.notes,
    clientName: event.client?.name ?? null,
    serviceName: event.serviceType?.name ?? null,
    priceCents: event.serviceType?.priceCents ?? null,
  }));
}

// Kept as its own name so the week grid reads intentionally — the range it
// passes just happens to be Mon–Ne (see getWeekRange).
export function getEventsForWeek(providerId: string, start: Date, end: Date) {
  return getEventsInRange(providerId, start, end);
}

export async function getActiveAssignmentsForProvider(providerId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `assignmentId:id,
       client:clients ( id, name ),
       serviceType:service_types ( id, name )`
    )
    .eq("provider_id", providerId)
    .eq("status", "active")
    .returns<
      {
        assignmentId: string;
        client: { id: string; name: string } | null;
        serviceType: { id: string; name: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .map((assignment) => ({
      assignmentId: assignment.assignmentId,
      clientId: assignment.client!.id,
      clientName: assignment.client!.name,
      serviceTypeId: assignment.serviceType!.id,
      serviceName: assignment.serviceType!.name,
    }))
    .sort((a, b) => a.clientName.localeCompare(b.clientName, "cs"));
}
