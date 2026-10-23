import { createClient } from "@/lib/supabase/server";

export type ClientMeetingEvent = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  notes: string | null;
  clientMessage: string | null;
  serviceName: string | null;
  serviceCategory: string | null;
  assignmentId: string | null;
  // A booked training's content (calendar_events.training_plan_id).
  trainingPlanId: string | null;
  trainingFocus: string | null;
};

// Every calendar_event for this client, regardless of service category —
// a "setkání" (meeting) is any real contact with the client: a consultation,
// a training session, a massage. A calendar booking, not a separate dated
// log (that used to be client_consultations; it let a scheduled consultation
// and its write-up drift into two disconnected records, so it was folded
// into calendar_events instead — the notes field lives right on the booking
// now).
export async function getClientMeetingEvents(
  clientId: string
): Promise<ClientMeetingEvent[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id, startsAt:starts_at, endsAt:ends_at, status, notes, clientMessage:client_message,
       assignmentId:assignment_id, serviceType:service_types ( name, category ),
       trainingPlanId:training_plan_id,
       trainingPlan:training_plans!calendar_events_training_plan_id_fkey ( title, focus )`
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
        assignmentId: string | null;
        serviceType: { name: string; category: string } | null;
        trainingPlanId: string | null;
        trainingPlan: { title: string; focus: string | null } | null;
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
    serviceName: event.serviceType?.name ?? null,
    serviceCategory: event.serviceType?.category ?? null,
    assignmentId: event.assignmentId,
    trainingPlanId: event.trainingPlanId,
    trainingFocus: event.trainingPlan?.focus ?? event.trainingPlan?.title ?? null,
  }));
}
