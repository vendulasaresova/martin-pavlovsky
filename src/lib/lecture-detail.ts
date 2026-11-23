import {
  getMyLectureRegistration,
  getPublishedLectureById,
  type Lecture,
} from "@/lib/db/queries/lectures";
import { buildOrderMessage, paymentQrDataUrl } from "@/lib/payment-qr";

export type LectureDetailData = {
  lecture: Lecture;
  registration: { paidAt: string | null } | null;
  registrationClosed: boolean;
  qrDataUrl: string | null;
};

// Everything the lecture detail needs, for the public page and the client
// zone alike. Doesn't require the lecture to still be upcoming: a shared link
// shouldn't 404 once the event starts, registration just shows as closed.
// The payment QR only when there's something to pay: registered, a paid
// lecture, not settled yet.
export async function getLectureDetail(
  id: string,
  client: { id: string; name: string; email: string } | null
): Promise<LectureDetailData | null> {
  const lecture = await getPublishedLectureById(id);
  if (!lecture) return null;

  const registration = client ? await getMyLectureRegistration(lecture.id, client.id) : null;
  const registrationClosed = lecture.startsAt.getTime() <= new Date().getTime();

  const qrDataUrl =
    client && registration && !registration.paidAt && lecture.priceCents !== null
      ? await paymentQrDataUrl({
          amountCents: lecture.priceCents,
          message: buildOrderMessage({ email: client.email, subject: lecture.title }),
        })
      : null;

  return { lecture, registration, registrationClosed, qrDataUrl };
}
