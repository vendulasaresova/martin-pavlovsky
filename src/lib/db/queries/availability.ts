import { createClient } from "@/lib/supabase/server";

export type BookingCategory = "trenink" | "vyziva" | "regenerace";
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

// Dashboard "last-minute opening" nudge — the single soonest slot across
// every bookable service, within a short window (a slot three weeks out
// isn't "last minute"). Checks each service's own get_public_available_slots
// in parallel; a solo trainer only has a handful of service types, so this
// stays cheap. Returns null rather than an empty result shape so the caller
// can decide not to render anything when there's nothing to promote.
export async function getSoonestAvailableSlot(
  services: { id: string; name: string }[],
  withinDays = 3
) {
  const results = await Promise.all(
    services.map(async (service) => {
      const slots = await getPublicAvailableSlots({
        serviceTypeId: service.id,
        days: withinDays,
      });
      return slots.map((slot) => ({ ...slot, service }));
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
