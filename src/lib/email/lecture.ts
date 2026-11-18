import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";

import { paymentBlock } from "@/lib/email/payment-block";
import { sendEmail } from "@/lib/email/send";
import { lectureRegistrationEmail, trainerLectureRegistrationEmail } from "@/lib/email/templates";

// Confirmation to whoever registered (with the payment QR for a paid
// lecture) and a heads-up to Martin. Shared with the client zone's own
// registerForLecture.
export async function scheduleLectureEmails(
  supabase: SupabaseClient,
  lectureId: string,
  client: { name: string; email: string; phone: string | null; salutation?: string | null }
) {
  const { data: lecture } = await supabase
    .from("lectures")
    .select("title, location, startsAt:starts_at, priceCents:price_cents")
    .eq("id", lectureId)
    .maybeSingle<{ title: string; location: string; startsAt: string; priceCents: number | null }>();
  if (!lecture) return;
  const startsAt = new Date(lecture.startsAt);
  after(async () => {
    await sendEmail(
      lectureRegistrationEmail({
        to: client.email,
        salutation: client.salutation,
        title: lecture.title,
        startsAt,
        location: lecture.location,
        payment: lecture.priceCents
          ? await paymentBlock(lecture.priceCents, `${client.name} - ${lecture.title}`)
          : null,
      })
    );
    await sendEmail(trainerLectureRegistrationEmail({ title: lecture.title, startsAt, lectureId, client }));
  });
}
