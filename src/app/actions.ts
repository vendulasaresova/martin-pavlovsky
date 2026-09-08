"use server";

import type { BookingCategory } from "@/lib/db/queries/availability";
import { createClient } from "@/lib/supabase/server";

// Public — no session required. Backed by the create_public_booking()
// SECURITY DEFINER function (0010 migration, category param added in 0043),
// which independently re-validates the slot against availability and
// existing events before writing, so this action doesn't need to duplicate
// that logic — it just forwards input and turns a thrown Postgres exception
// into a friendly message for the widget.
export async function createPublicBooking(input: {
  name: string;
  email: string;
  phone: string;
  message: string;
  startsAtISO: string;
  endsAtISO: string;
  category?: BookingCategory;
}) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("create_public_booking", {
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone || null,
    p_message: input.message || null,
    p_starts_at: input.startsAtISO,
    p_ends_at: input.endsAtISO,
    p_category: input.category ?? null,
  });

  if (error) {
    return {
      ok: false as const,
      error:
        error.message?.includes("no longer available") ||
        error.message?.includes("outside availability")
          ? "Tento termín už bohužel není volný. Zkus prosím jiný."
          : "Rezervaci se nepodařilo uložit. Zkus to prosím znovu.",
    };
  }

  return { ok: true as const };
}

// Public — no session required. Backed by register_for_lecture() (0035
// migration), which finds-or-creates the client by email (same logic as
// create_public_booking above) and re-validates the lecture is actually
// published and still upcoming server-side.
export async function registerForLecturePublic(input: {
  lectureId: string;
  name: string;
  email: string;
  phone: string;
}) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("register_for_lecture", {
    p_lecture_id: input.lectureId,
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone || null,
  });

  if (error) {
    return {
      ok: false as const,
      error: error.message?.includes("already registered")
        ? "Na tuhle akci už jsi přihlášená/ý."
        : error.message?.includes("registration closed")
          ? "Registrace na tuhle akci už bohužel skončila."
          : "Registraci se nepodařilo uložit. Zkus to prosím znovu.",
    };
  }

  return { ok: true as const };
}
