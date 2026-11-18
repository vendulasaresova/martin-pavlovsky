import { NextResponse, type NextRequest } from "next/server";

import { shiftDateString, todayDateString } from "@/lib/date";
import { sendEmail } from "@/lib/email/send";
import { reminderEmail } from "@/lib/email/templates";
import { createAdminClient } from "@/lib/supabase/admin";

// Day-before reminders. Vercel Cron calls this once a day (vercel.json) with
// "Authorization: Bearer $CRON_SECRET"; every booked session tomorrow
// (Prague time, the server's TZ, see instrumentation.ts) whose client has
// an e-mail gets one reminder, marked with reminder_sent_at so a second
// run the same day sends nothing twice.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const tomorrow = shiftDateString(todayDateString(), 1);
  const from = new Date(`${tomorrow}T00:00:00`);
  const to = new Date(`${tomorrow}T23:59:59.999`);

  const supabase = createAdminClient();
  const { data: events, error } = await supabase
    .from("calendar_events")
    .select("id, startsAt:starts_at, client:clients(email, salutation), serviceType:service_types(name)")
    .eq("status", "booked")
    .not("client_id", "is", null)
    .is("reminder_sent_at", null)
    .gte("starts_at", from.toISOString())
    .lte("starts_at", to.toISOString())
    .returns<
      {
        id: string;
        startsAt: string;
        client: { email: string; salutation: string | null } | null;
        serviceType: { name: string } | null;
      }[]
    >();

  if (error) {
    console.error("[cron/pripominky]", error);
    return NextResponse.json({ error: "query failed" }, { status: 500 });
  }

  let sent = 0;
  for (const event of events ?? []) {
    if (!event.client?.email) continue;
    // Marked first: better one missed reminder than the same one twice.
    const { error: markError } = await supabase
      .from("calendar_events")
      .update({ reminder_sent_at: new Date().toISOString() })
      .eq("id", event.id)
      .is("reminder_sent_at", null);
    if (markError) continue;
    await sendEmail(
      reminderEmail({
        to: event.client.email,
        salutation: event.client.salutation,
        serviceName: event.serviceType?.name ?? "Setkání",
        startsAt: new Date(event.startsAt),
      })
    );
    sent++;
  }

  return NextResponse.json({ ok: true, date: tomorrow, sent });
}
