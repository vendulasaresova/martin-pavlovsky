"use server";

import { revalidatePath } from "next/cache";

import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import { getIntroConsultationService } from "@/lib/db/queries/services";
import { createClient } from "@/lib/supabase/server";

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

// Public — no session required. Backed by create_gift_voucher_request()
// (0073 migration): a lead, not an automated purchase — no Stripe account
// exists yet, so Martin arranges payment and the voucher itself by hand
// after seeing the request in /admin/poukazky.
export async function createGiftVoucherRequest(
  input:
    | {
        buyerName: string;
        buyerEmail: string;
        buyerPhone: string;
        recipientName: string;
        note: string;
        optionType: "service";
        serviceId: string;
      }
    | {
        buyerName: string;
        buyerEmail: string;
        buyerPhone: string;
        recipientName: string;
        note: string;
        optionType: "amount";
        amountKc: number;
      }
) {
  const supabase = await createClient();

  const { error } = await supabase.rpc("create_gift_voucher_request", {
    p_buyer_name: input.buyerName,
    p_buyer_email: input.buyerEmail,
    p_buyer_phone: input.buyerPhone || null,
    p_recipient_name: input.recipientName || null,
    p_option_type: input.optionType,
    p_service_id: input.optionType === "service" ? input.serviceId : null,
    p_amount_cents: input.optionType === "amount" ? Math.round(input.amountKc * 100) : null,
    p_note: input.note || null,
  });

  if (error) {
    return {
      ok: false as const,
      error: "Žádost se nepodařilo odeslat. Zkus to prosím znovu.",
    };
  }

  return { ok: true as const };
}
