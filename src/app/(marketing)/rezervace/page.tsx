import type { Metadata } from "next";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { Eyebrow } from "@/components/ui/eyebrow";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import { getIntroConsultationService } from "@/lib/db/queries/services";
import { groupSlotsByDay } from "@/lib/booking-slots";

// The booking widget needs a fresh read of availability_windows/calendar_events
// on every visit — a stale slot list would risk double-booking — so this page
// can't be statically prerendered.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Úvodní setkání zdarma",
  description:
    "Domluv si nezávazné úvodní setkání zdarma, zhruba 15 až 20 minut. Potvrzení ti přijde na e-mail.",
  alternates: { canonical: "/rezervace" },
};

// Just one thing to book here: the free intro call (see
// getIntroConsultationService). A signed-out visitor isn't a client yet —
// everything else (trénink, masáž, opakovaná konzultace) only makes sense
// once Martin's actually met them, so it's booked from the client zone's
// own BookingSheet instead, not offered here. No category tabs, no service
// picker — just the calendar.
export default async function BookingPage() {
  const service = await getIntroConsultationService().catch((error) => {
    console.error("getIntroConsultationService failed:", error);
    return null;
  });

  let daySlots: DaySlots[] = [];
  if (service) {
    const slots = await getPublicAvailableSlots({
      serviceTypeId: service.id,
    }).catch((error) => {
      console.error("getPublicAvailableSlots failed:", error);
      return [];
    });
    daySlots = groupSlotsByDay(slots);
  }

  return (
    <section className="flex flex-1 flex-col bg-inverse text-inverse-foreground">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
        <Eyebrow className="text-inverse-foreground/50">Rezervace</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
          Domluvme si úvodní setkání.
        </h1>
        <p className="max-w-md opacity-70 text-pretty">
          Nezávazné a zdarma, cca 15–20 minut. Řekneme si, co řešíš, a jestli
          a jak dál — vyber si volný termín.
        </p>

        {service ? (
          <div className="mt-2 w-full">
            <BookingWidget daySlots={daySlots} serviceTypeId={service.id} />
          </div>
        ) : (
          <p className="text-sm opacity-70">
            Rezervaci teď bohužel nejde načíst — napiš mi prosím přímo.
          </p>
        )}

        <p className="text-sm opacity-70">
          Nevyhovuje žádný termín?{" "}
          <a
            href="mailto:martinpavlovsky@email.cz"
            className="underline underline-offset-4 hover:no-underline"
          >
            Napiš na e-mail
          </a>{" "}
          nebo{" "}
          <a
            href={TRAINER_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:no-underline"
          >
            na WhatsApp
          </a>
          .
        </p>
      </div>
    </section>
  );
}
