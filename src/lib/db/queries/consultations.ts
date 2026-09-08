import { createClient } from "@/lib/supabase/server";

export type ClientConsultationEvent = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  notes: string | null;
  clientMessage: string | null;
  serviceName: string | null;
};

// Every calendar_event for this client whose service is in the "vyziva"
// category — a consultation is a real calendar booking, not a separate
// dated log (that used to be client_consultations; it let a scheduled
// consultation and its write-up drift into two disconnected records, so it
// was folded into calendar_events instead — the notes field lives right on
// the booking now). Filtered client-side rather than via an embedded-table
// PostgREST filter — a client's event count is small, and it keeps the
// query simple.
export async function getClientConsultationEvents(
  clientId: string
): Promise<ClientConsultationEvent[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id, startsAt:starts_at, endsAt:ends_at, status, notes, clientMessage:client_message,
       serviceType:service_types ( name, category )`
    )
    .eq("client_id", clientId)
    .order("starts_at", { ascending: true })
    .returns<
      {
        id: string;
        startsAt: string;
        endsAt: string;
        status: string;
        notes: string | null;
        clientMessage: string | null;
        serviceType: { name: string; category: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? [])
    .filter((event) => event.serviceType?.category === "vyziva")
    .map((event) => ({
      id: event.id,
      startsAt: new Date(event.startsAt),
      endsAt: new Date(event.endsAt),
      status: event.status,
      notes: event.notes,
      clientMessage: event.clientMessage,
      serviceName: event.serviceType?.name ?? null,
    }));
}
