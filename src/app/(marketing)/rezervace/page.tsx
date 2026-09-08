import type { Metadata } from "next";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { Eyebrow } from "@/components/ui/eyebrow";
import { TRAINER_WHATSAPP_URL } from "@/lib/constants";
import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import { dateKeyLocal, formatCzechShortDate, formatCzechTime } from "@/lib/date";

// The booking widget needs a fresh read of availability_windows/calendar_events
// on every visit — a stale slot list would risk double-booking — so this page
// can't be statically prerendered.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rezervace",
  description:
    "Vyber si volný termín první konzultace — nezávazně a zdarma. Potvrzení přijde na e-mail.",
};

export default async function BookingPage() {
  // A DB/RPC hiccup shouldn't take the whole page down — degrade to the
  // widget's own "no slots" fallback instead of throwing through the render.
  const slots = await getPublicAvailableSlots().catch((error) => {
    console.error("getPublicAvailableSlots failed:", error);
    return [];
  });

  const daySlotsMap = new Map<string, DaySlots>();
  for (const slot of slots) {
    const key = dateKeyLocal(slot.startsAt);
    let day = daySlotsMap.get(key);
    if (!day) {
      day = { dateKey: key, label: formatCzechShortDate(slot.startsAt), slots: [] };
      daySlotsMap.set(key, day);
    }
    day.slots.push({
      startsAtISO: slot.startsAt.toISOString(),
      endsAtISO: slot.endsAt.toISOString(),
      timeLabel: formatCzechTime(slot.startsAt),
    });
  }
  const daySlots = Array.from(daySlotsMap.values());

  return (
    <section className="flex flex-1 flex-col bg-foreground text-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
        <Eyebrow className="text-background/50">Rezervace</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
          Domluvme si první konzultaci.
        </h1>
        <p className="max-w-md opacity-70 text-pretty">
          Vyber si volný termín — potvrzení přijde na e-mail. Nezávazně a zdarma.
        </p>

        <div className="mt-2 w-full">
          <BookingWidget daySlots={daySlots} />
        </div>

        <p className="text-sm opacity-70">
          Nevyhovuje žádný termín?{" "}
          <a
            href="mailto:ahoj@martinpavlovsky.cz"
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
