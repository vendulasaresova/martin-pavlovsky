import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";

import { sendEmail } from "@/lib/email/send";
import { bookingCancelledEmail, bookingMovedEmail, paymentReceivedEmail } from "@/lib/email/templates";

// E-mails to a client triggered by Martin's own actions in admin (a
// confirmed payment, a cancelled or moved session). Plain helpers, not
// server actions: the admin actions call them with their own Supabase
// client, so RLS still scopes every read to Martin's clients.

export type EventEmailContext = {
  startsAt: Date;
  clientEmail: string;
  serviceName: string;
};

// Read before the change (a deleted event can't be read after). Null when
// there's nobody to tell: no client, cancelled already, or in the past.
export async function eventEmailContext(supabase: SupabaseClient, eventId: string): Promise<EventEmailContext | null> {
  const { data } = await supabase
    .from("calendar_events")
    .select("startsAt:starts_at, status, client:clients(email), serviceType:service_types(name)")
    .eq("id", eventId)
    .maybeSingle<{
      startsAt: string;
      status: string;
      client: { email: string } | null;
      serviceType: { name: string } | null;
    }>();
  if (!data?.client?.email || data.status === "cancelled") return null;
  const startsAt = new Date(data.startsAt);
  if (startsAt.getTime() <= Date.now()) return null;
  return { startsAt, clientEmail: data.client.email, serviceName: data.serviceType?.name ?? "Setkání" };
}

export function scheduleCancelledEmail(ctx: EventEmailContext | null) {
  if (!ctx) return;
  const email = bookingCancelledEmail({ to: ctx.clientEmail, serviceName: ctx.serviceName, startsAt: ctx.startsAt });
  after(() => sendEmail(email));
}

// Only when the time really changed (editing a note isn't news).
export function scheduleMovedEmail(ctx: EventEmailContext | null, newStartsAt: Date) {
  if (!ctx || ctx.startsAt.getTime() === newStartsAt.getTime()) return;
  const email = bookingMovedEmail({
    to: ctx.clientEmail,
    serviceName: ctx.serviceName,
    from: ctx.startsAt,
    to_: newStartsAt,
  });
  after(() => sendEmail(email));
}

export async function schedulePaymentReceivedEmail(
  supabase: SupabaseClient,
  v: { clientId: string; what: string; amountCents: number; startsAt?: Date | null }
) {
  const { data: client } = await supabase
    .from("clients")
    .select("email")
    .eq("id", v.clientId)
    .maybeSingle<{ email: string }>();
  if (!client?.email) return;
  const email = paymentReceivedEmail({ to: client.email, what: v.what, amountCents: v.amountCents, startsAt: v.startsAt });
  after(() => sendEmail(email));
}
