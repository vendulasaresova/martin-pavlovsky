import { createClient } from "@/lib/supabase/server";

export type BookableService = {
  id: string;
  name: string;
  category: string;
  priceCents: number | null;
  durationMinutes: number;
};

// The full offering catalog (Ceník) — global, not client-scoped (RLS:
// service_types_select_authenticated allows any signed-in user to read it).
// Powers the "Služba" picker in BookingSheet and the public /rezervace
// widget: a client (or visitor) books directly off this list rather than
// being limited to services already assigned to them —
// create_client_booking_for_service()/create_public_booking() create the
// assignment on the fly the first time someone books a given service.
// Filtered to duration_minutes IS NOT NULL — "cyclic" deliverables
// (nutrition/training plans) aren't a single time-boxed session and have no
// duration to build a calendar slot from, so they're not bookable here.
export async function getBookableServices(): Promise<BookableService[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, name, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .not("duration_minutes", "is", null)
    .order("category")
    .order("name")
    .returns<BookableService[]>();

  if (error) throw error;
  return data ?? [];
}
