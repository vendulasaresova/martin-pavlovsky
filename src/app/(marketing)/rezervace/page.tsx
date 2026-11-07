import type { Metadata } from "next";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { MassageBooking, type MassageOption } from "@/components/booking/massage-booking";
import { SiteButton } from "@/components/site/site-button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import {
  TRAINER_PHONE_HREF,
  TRAINER_PHONE_LABEL,
  TRAINER_WHATSAPP_MASSAGE_URL,
  TRAINER_WHATSAPP_URL,
} from "@/lib/constants";
import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import {
  getIntroConsultationService,
  getMassageServices,
} from "@/lib/db/queries/services";
import { groupSlotsByDay } from "@/lib/booking-slots";

// The booking widget needs a fresh read of availability_windows/calendar_events
// on every visit — a stale slot list would risk double-booking — so this page
// can't be statically prerendered.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Úvodní setkání zdarma",
  description:
    "Domluv si nezávazné úvodní setkání zdarma, zhruba 15 minut. Potvrzení ti přijde na e-mail.",
  alternates: { canonical: "/rezervace" },
};

async function loadDaySlots(serviceTypeId: string): Promise<DaySlots[]> {
  const slots = await getPublicAvailableSlots({ serviceTypeId }).catch((error) => {
    console.error("getPublicAvailableSlots failed:", error);
    return [];
  });
  return groupSlotsByDay(slots);
}

// Massage lengths that have at least one free slot. Empty when Martin hasn't
// opened any massage blocks, and the page falls back to the intro call.
async function loadMassageOptions(): Promise<MassageOption[]> {
  const services = await getMassageServices().catch((error) => {
    console.error("getMassageServices failed:", error);
    return [];
  });
  const options = await Promise.all(
    services.map(async (service) => ({
      serviceTypeId: service.id,
      label:
        service.priceCents === null
          ? `${service.durationMinutes} min`
          : `${service.durationMinutes} min · ${(service.priceCents / 100).toLocaleString("cs-CZ")} Kč`,
      daySlots: await loadDaySlots(service.id),
    }))
  );
  return options.filter((option) => option.daySlots.length > 0);
}

// By default just one thing to book here: the free intro call (see
// getIntroConsultationService). A signed-out visitor isn't a client yet —
// trénink, výživa and opakovaná konzultace only make sense once Martin's
// actually met them, so they're booked from the client zone's own
// BookingSheet instead. The one exception is masáž (?sluzba=masaz, linked
// from the massage CTA): it needs no intake, so it's bookable directly
// whenever Martin has opened massage blocks — and when he hasn't, the page
// says so and offers a call or a WhatsApp message instead (someone who
// wants a massage needs a time, not a get-acquainted call).
export default async function BookingPage({ searchParams }: PageProps<"/rezervace">) {
  const { sluzba } = await searchParams;
  const isMassage = sluzba === "masaz";
  const massageOptions = isMassage ? await loadMassageOptions() : [];
  const bookMassage = massageOptions.length > 0;

  const massageContactOnly = isMassage && !bookMassage;

  const service = isMassage
    ? null
    : await getIntroConsultationService().catch((error) => {
        console.error("getIntroConsultationService failed:", error);
        return null;
      });
  const daySlots = service ? await loadDaySlots(service.id) : [];

  return (
    <section className="flex flex-1 flex-col bg-inverse text-inverse-foreground">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
        <Eyebrow className="text-inverse-foreground/50">Rezervace</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
          {isMassage ? "Objednej se na masáž." : "Domluvme si úvodní setkání."}
        </h1>
        <p className="max-w-md opacity-70 text-pretty">
          {bookMassage
            ? "Vyber si délku a volný termín. Potvrzení ti přijde na e-mail."
            : isMassage
              ? "Na masáž teď nemám vypsané volné termíny. Zavolej mi nebo napiš na WhatsApp a termín domluvíme."
              : "Nezávazné a zdarma, cca 15 minut. Řekneme si, co od spolupráce čekáš a co ti můžu nabídnout. Případně rovnou domluvíme další termín."}
        </p>

        {bookMassage ? (
          <div className="mt-2 w-full">
            <MassageBooking options={massageOptions} />
          </div>
        ) : massageContactOnly ? (
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <SiteButton href={TRAINER_PHONE_HREF} variant="inverse">
              Zavolat {TRAINER_PHONE_LABEL}
            </SiteButton>
            <SiteButton href={TRAINER_WHATSAPP_MASSAGE_URL} variant="inverse-ghost">
              <WhatsAppIcon className="size-4" />
              Napsat na WhatsApp
            </SiteButton>
          </div>
        ) : service ? (
          <div className="mt-2 w-full">
            <BookingWidget daySlots={daySlots} serviceTypeId={service.id} />
          </div>
        ) : (
          <p className="text-sm opacity-70">
            Rezervaci teď bohužel nejde načíst — napiš mi prosím přímo.
          </p>
        )}

        {!massageContactOnly && (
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
        )}
      </div>
    </section>
  );
}
