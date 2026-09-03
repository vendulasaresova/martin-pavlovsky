import { createClient } from "@/lib/supabase/server";

export type BookableService = {
  id: string;
  name: string;
  category: string;
  priceCents: number | null;
};

// The full offering catalog (Ceník) — global, not client-scoped (RLS:
// service_types_select_authenticated allows any signed-in user to read it).
// Powers the "Služba" picker in BookingSheet: a client books directly off
// this list rather than being limited to services already assigned to them
// — create_client_booking_for_service() (0027 migration) creates the
// assignment on the fly the first time they book a given service.
export async function getBookableServices(): Promise<BookableService[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, name, category, priceCents:price_cents")
    .order("category")
    .order("name")
    .returns<BookableService[]>();

  if (error) throw error;
  return data ?? [];
}
