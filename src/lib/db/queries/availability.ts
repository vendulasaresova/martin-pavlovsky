import { createClient } from "@/lib/supabase/server";

export type BookingCategory = "trenink" | "vyziva" | "regenerace" | "kineziotejping";
export type AvailabilityRecurrenceUnit = "day" | "week";

export async function getAvailabilityWindows(providerId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("availability_windows")
    .select(
      "id, weekday, startTime:start_time, endTime:end_time, categories, startDate:start_date, recurrenceUnit:recurrence_unit, intervalWeeks:interval_weeks, endDate:end_date"
    )
    .eq("provider_id", providerId)
    .order("weekday", { ascending: true })
    .order("start_time", { ascending: true })
    .returns<
      {
        id: string;
        weekday: number;
        startTime: string;
        endTime: string;
        categories: BookingCategory[];
        startDate: string;
        recurrenceUnit: AvailabilityRecurrenceUnit;
        intervalWeeks: number;
        endDate: string | null;
      }[]
    >();

  if (error) throw error;

  return data ?? [];
}

// Calls the get_public_available_slots() SECURITY DEFINER function instead
// of reading availability_windows/calendar_events directly — those are
// RLS-restricted to `authenticated` provider rows, and the function is the
// only thing granted to `anon` (see 0010 migration). Works for both the
// public widget and the client zone's booking sheet, so no auth branching
// needed here. Slot width/spacing comes from the service's own
// duration_minutes (0049 migration) — a 30-minute massage no longer
// occupies a flat 60-minute block, so a second one can follow right after.
export async function getPublicAvailableSlots({
  serviceTypeId,
  days = 21,
}: {
  serviceTypeId: string;
  days?: number;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_public_available_slots", {
    p_service_type_id: serviceTypeId,
    p_days: days,
  });

  if (error) throw error;

  const rows = (data ?? []) as { starts_at: string; ends_at: string }[];

  return rows.map((slot) => ({
    startsAt: new Date(slot.starts_at),
    endsAt: new Date(slot.ends_at),
  }));
}

// How far back "a service the client uses" reaches for someone with no
// active assignment anymore — recent enough that offering it again reads as
// a natural follow-up, not a cold re-sell to someone who left long ago.
const RECENT_SERVICE_DAYS = 180;

// Service types this client actually uses — from their active assignments
// (balíčky, ongoing services, and the single-session assignment a booking
// auto-creates) plus anything they've booked in the last RECENT_SERVICE_DAYS.
// Drives which freed-up slots the dashboard card may offer them.
export async function getClientServiceTypeIds(clientId: string) {
  const supabase = await createClient();
  const since = new Date(Date.now() - RECENT_SERVICE_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const [assignments, events] = await Promise.all([
    supabase
      .from("client_service_assignments")
      .select("serviceTypeId:service_type_id")
      .eq("client_id", clientId)
      .eq("status", "active"),
    supabase
      .from("calendar_events")
      .select("serviceTypeId:service_type_id")
      .eq("client_id", clientId)
      .neq("status", "cancelled")
      .gte("starts_at", since),
  ]);

  if (assignments.error) throw assignments.error;
  if (events.error) throw events.error;

  return new Set(
    [...(assignments.data ?? []), ...(events.data ?? [])]
      .map((row) => row.serviceTypeId as string | null)
      .filter((id): id is string => !!id)
  );
}

// Dashboard "Uvolnilo se místo na poslední chvíli" card — only a slot that
// opened up because someone cancelled (get_freed_slots, drizzle/0098), only
// for a service the client uses, only within the next few days, and only
// while it's still free (nobody rebooked it: it must still come back from
// get_public_available_slots). A plain open slot never qualifies — with a
// lot of free availability the card would otherwise show all the time and
// stop meaning anything. Null = render nothing.
export async function getFreedSlotForClient(
  services: { id: string; name: string }[],
  withinDays = 5
) {
  if (services.length === 0) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_freed_slots", { p_days: withinDays });
  if (error) throw error;

  const freed = ((data ?? []) as { starts_at: string; ends_at: string }[]).map((row) => ({
    startsAt: new Date(row.starts_at).getTime(),
    endsAt: new Date(row.ends_at).getTime(),
  }));
  if (freed.length === 0) return null;

  const results = await Promise.all(
    services.map(async (service) => {
      const slots = await getPublicAvailableSlots({
        serviceTypeId: service.id,
        days: withinDays,
      });
      return slots
        .filter((slot) =>
          freed.some(
            (f) => slot.startsAt.getTime() < f.endsAt && slot.endsAt.getTime() > f.startsAt
          )
        )
        .map((slot) => ({ ...slot, service }));
    })
  );

  const soonest = results
    .flat()
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];

  if (!soonest) return null;
  return {
    serviceTypeId: soonest.service.id,
    serviceName: soonest.service.name,
    startsAt: soonest.startsAt,
    endsAt: soonest.endsAt,
  };
}

// "Nejbližší volné termíny" reminder on the dashboard (shown instead of the
// empty-schedule card when the client has nothing booked) — the service
// they used most recently, else one from an active assignment, and its next
// few open slots. Null when there's no such service or nothing is free.
export async function getSlotReminderForClient(
  clientId: string,
  services: { id: string; name: string }[],
  { slotCount = 3, withinDays = 21 } = {}
) {
  if (services.length === 0) return null;
  const supabase = await createClient();
  const serviceIds = services.map((s) => s.id);

  const { data: lastEvent, error } = await supabase
    .from("calendar_events")
    .select("serviceTypeId:service_type_id")
    .eq("client_id", clientId)
    .neq("status", "cancelled")
    .in("service_type_id", serviceIds)
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  // `services` is already limited to what the client uses (see
  // getClientServiceTypeIds), so without a past booking any of them is an
  // active assignment's service.
  const service = services.find((s) => s.id === lastEvent?.serviceTypeId) ?? services[0];

  const slots = await getPublicAvailableSlots({ serviceTypeId: service.id, days: withinDays });
  if (slots.length === 0) return null;

  return {
    serviceTypeId: service.id,
    serviceName: service.name,
    slots: slots.slice(0, slotCount),
  };
}
