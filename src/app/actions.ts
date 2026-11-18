"use server";

import { revalidatePath } from "next/cache";

import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import { getIntroConsultationService } from "@/lib/db/queries/services";
import { paymentQrDataUrl } from "@/lib/payment-qr";
import { createClient } from "@/lib/supabase/server";
import { INTAKE_LEAD_HOURS } from "@/lib/constants";

// Client-callable wrapper so BookingSheet (client zone) can refetch slots
// itself whenever the selected service changes — slot width/spacing now
// depends on that service's duration_minutes, so a fixed slot list handed
// down once from the page's own initial render is no longer enough. Dates
// serialize to ISO strings across the server-action boundary; the caller
// converts them back.
export async function getAvailableSlotsForService(serviceTypeId: string) {
  const slots = await getPublicAvailableSlots({ serviceTypeId });
  return slots.map((slot) => ({
    startsAt: slot.startsAt.toISOString(),
    endsAt: slot.endsAt.toISOString(),
  }));
}

// Client-callable lookup so InlineBookingCta (any marketing-page CTA that
// expands into the booking widget in place, instead of linking out to
// /rezervace) can fetch the intro service's id itself on expand, without
// every host page needing to thread it down as a prop.
export async function getIntroServiceTypeId() {
  const service = await getIntroConsultationService();
  return service?.id ?? null;
}

// Public — no session required. Backed by the create_public_booking()
// SECURITY DEFINER function (0010 migration, service_type_id param since
// 0049), which independently re-validates the slot against availability and
// existing events — and derives the end time from the service's own
// duration_minutes rather than trusting a client-sent end time — so this
// action doesn't need to duplicate that logic — it just forwards input and
// turns a thrown Postgres exception into a friendly message for the widget.
export async function createPublicBooking(input: {
  name: string;
  email: string;
  phone: string;
  message: string;
  startsAtISO: string;
  serviceTypeId: string;
}) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("create_public_booking", {
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone || null,
    p_message: input.message || null,
    p_starts_at: input.startsAtISO,
    p_service_type_id: input.serviceTypeId,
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

// Public — no session required. Backed by create_public_order() (0096
// migration), which does all the real work: finds-or-creates the client by
// e-mail, prices the order server-side (never trusts a client-sent amount),
// and — for a plan (Nutriční/Tréninkový) — also books the required
// Konzultace slot alongside it. Returns null (and the UI shows "už máš
// zaplaceno") when an existing paid balíček already covers what was just
// booked, which is the one case with nothing left to pay.
export async function createPublicOrder(input: {
  name: string;
  email: string;
  phone: string;
  serviceTypeId: string;
  units: number | null;
  bundle: boolean;
  startsAtISO: string | null;
}) {
  const supabase = await createClient();

  // A nutrition plan's úvodní konzultace needs the vstupní dotazník first,
  // so it can't start sooner than INTAKE_LEAD_HOURS from now — the order
  // sheet's calendar already hides earlier slots, this is the backstop.
  if (input.startsAtISO) {
    const { data: service } = await supabase
      .from("service_types")
      .select("slug")
      .eq("id", input.serviceTypeId)
      .maybeSingle();
    const earliest = Date.now() + INTAKE_LEAD_HOURS * 60 * 60 * 1000;
    if (service?.slug?.startsWith("nutricni-plan") && new Date(input.startsAtISO).getTime() < earliest) {
      return {
        ok: false as const,
        error: "Úvodní konzultaci k výživovému plánu si můžeš rezervovat nejdřív za 2 dny, ať stihneš vyplnit vstupní anamnézu.",
      };
    }
  }

  const { data, error } = await supabase
    .rpc("create_public_order", {
      p_name: input.name,
      p_email: input.email,
      p_phone: input.phone || null,
      p_service_type_id: input.serviceTypeId,
      p_units: input.units,
      p_bundle: input.bundle,
      p_starts_at: input.startsAtISO,
    })
    .single<{
      out_assignment_id: string;
      out_linked_assignment_id: string | null;
      out_event_id: string | null;
      out_total_price_cents: number | null;
      out_currency: string;
    }>();

  if (error || !data) {
    return {
      ok: false as const,
      error:
        error?.message?.includes("no longer available") ||
        error?.message?.includes("outside availability")
          ? "Tento termín už bohužel není volný. Zkus prosím jiný."
          : "Objednávku se nepodařilo vytvořit. Zkus to prosím znovu.",
    };
  }

  if (data.out_total_price_cents === null) {
    return { ok: true as const, qrDataUrl: null, amountCents: null };
  }

  const qrDataUrl = await paymentQrDataUrl({
    amountCents: data.out_total_price_cents,
    message: `${input.name} - objednávka z webu`,
  });

  return {
    ok: true as const,
    qrDataUrl,
    amountCents: data.out_total_price_cents,
    currency: data.out_currency,
  };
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

  revalidatePath(`/prednasky/${input.lectureId}`);
  return { ok: true as const };
}
