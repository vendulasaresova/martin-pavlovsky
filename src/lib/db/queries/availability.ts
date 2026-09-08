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
// public widget and the admin preview, so no auth branching needed here.
// `category` narrows to blocks tagged for it (0043 migration); omitted or
// undefined returns slots from every block regardless of category.
export async function getPublicAvailableSlots({
  slotMinutes = 60,
  days = 21,
  category,
}: {
  slotMinutes?: number;
  days?: number;
  category?: BookingCategory;
} = {}) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_public_available_slots", {
    p_slot_minutes: slotMinutes,
    p_days: days,
    p_category: category ?? null,
  });

  if (error) throw error;

  const rows = (data ?? []) as { starts_at: string; ends_at: string }[];

  return rows.map((slot) => ({
    startsAt: new Date(slot.starts_at),
    endsAt: new Date(slot.ends_at),
  }));
}
