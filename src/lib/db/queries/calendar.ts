import { createClient } from "@/lib/supabase/server";

// Every calendar_event whose start falls in [start, end] — the shared base
// for both the admin calendar grid and the Přehled dashboard's rolling
// "next 7 days" window.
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
       status, notes, clientMessage:client_message,
       client:clients ( name ),
       serviceType:service_types ( name, category, priceCents:price_cents )`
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
        clientMessage: string | null;
        client: { name: string } | null;
        serviceType: { name: string; category: string; priceCents: number } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? []).map((event) => ({
    id: event.id,
    startsAt: new Date(event.startsAt),
    endsAt: new Date(event.endsAt),
    status: event.status,
    notes: event.notes,
    clientMessage: event.clientMessage,
    clientName: event.client?.name ?? null,
    serviceName: event.serviceType?.name ?? null,
    serviceCategory: event.serviceType?.category ?? null,
    priceCents: event.serviceType?.priceCents ?? null,
  }));
}

// Feeds the "Nová událost" dialog's client picker — just enough to know
// which clients have an active service and which category(ies) each is in,
// since the admin now picks a category there rather than a specific
// service (createEvent resolves the exact assignment server-side).
export async function getActiveAssignmentsForProvider(providerId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `client:clients ( id, name ),
       serviceType:service_types ( category )`
    )
    .eq("provider_id", providerId)
    .eq("status", "active")
    .returns<
      {
        client: { id: string; name: string } | null;
        serviceType: { category: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .map((assignment) => ({
      clientId: assignment.client!.id,
      clientName: assignment.client!.name,
      serviceCategory: assignment.serviceType?.category ?? "",
    }))
    .sort((a, b) => a.clientName.localeCompare(b.clientName, "cs"));
}
