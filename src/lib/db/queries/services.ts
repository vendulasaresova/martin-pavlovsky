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

// The one thing a signed-out visitor can book on the public /rezervace page
// — a free, ~15 min "get acquainted" call. Deliberately not the same
// service as "Vstupní konzultace" (paid, 45 min, anamnéza + InBody — the
// real intake, booked once someone's already a client-in-progress): the two
// used to blur together under one name, which is how the site ended up
// promising a free consultation while the only bookable one cost 800 Kč.
// Matched by slug, not name — slugs are the table's actual unique key,
// names are just display text an admin could edit later.
export async function getIntroConsultationService(): Promise<BookableService | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, name, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .eq("slug", "uvodni-setkani")
    .not("duration_minutes", "is", null)
    .maybeSingle()
    .returns<BookableService | null>();

  if (error) throw error;
  return data;
}

// The massage lengths (masaz-30 / masaz-60 / masaz-90) — the one exception
// to "signed-out visitors only book the intro call": a massage doesn't need
// an intake first, so /rezervace?sluzba=masaz books it directly. Matched by
// slug prefix, not category: "regenerace" also covers non-massage services.
export async function getMassageServices(): Promise<BookableService[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("id, name, category, priceCents:price_cents, durationMinutes:duration_minutes")
    .like("slug", "masaz-%")
    .not("duration_minutes", "is", null)
    .order("duration_minutes")
    .returns<BookableService[]>();

  if (error) throw error;
  return data ?? [];
}
