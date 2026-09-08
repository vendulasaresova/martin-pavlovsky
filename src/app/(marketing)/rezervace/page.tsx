import type { Metadata } from "next";
import Link from "next/link";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { Eyebrow } from "@/components/ui/eyebrow";
import { BOOKING_CATEGORY_LABELS, TRAINER_WHATSAPP_URL } from "@/lib/constants";
import {
  getPublicAvailableSlots,
  type BookingCategory,
} from "@/lib/db/queries/availability";
import { getBookableServices, type BookableService } from "@/lib/db/queries/services";
import { groupSlotsByDay } from "@/lib/booking-slots";
import { cn } from "@/lib/utils";

// The booking widget needs a fresh read of availability_windows/calendar_events
// on every visit — a stale slot list would risk double-booking — so this page
// can't be statically prerendered.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rezervace",
  description:
    "Vyber si, co potřebuješ — trénink, konzultaci nebo masáž — a pak volný termín. Potvrzení přijde na e-mail.",
};

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  BookingCategory,
  string,
][];

function isBookingCategory(value: string): value is BookingCategory {
  return value in BOOKING_CATEGORY_LABELS;
}

function formatPrice(priceCents: number | null) {
  if (priceCents === null) return null;
  return `${(priceCents / 100).toLocaleString("cs-CZ")} Kč`;
}

export default async function BookingPage({
  searchParams,
}: PageProps<"/rezervace">) {
  const { category: categoryParam, service: serviceParam } = await searchParams;
  const rawCategory = Array.isArray(categoryParam) ? categoryParam[0] : categoryParam;
  const rawServiceId = Array.isArray(serviceParam) ? serviceParam[0] : serviceParam;

  // A DB hiccup shouldn't take the whole page down — degrade to an empty
  // picker instead of throwing through the render.
  const services = await getBookableServices().catch((error) => {
    console.error("getBookableServices failed:", error);
    return [] as BookableService[];
  });

  const selectedService = rawServiceId
    ? (services.find((s) => s.id === rawServiceId) ?? null)
    : null;

  // A picked service implies its own category, so the tabs still highlight
  // correctly even if only `?service=` is in the URL (e.g. a bookmarked link).
  const category =
    rawCategory && isBookingCategory(rawCategory)
      ? rawCategory
      : ((selectedService?.category as BookingCategory | undefined) ?? undefined);

  const servicesForCategory = category
    ? services.filter((s) => s.category === category)
    : [];

  let daySlots: DaySlots[] = [];
  if (selectedService) {
    const slots = await getPublicAvailableSlots({
      serviceTypeId: selectedService.id,
    }).catch((error) => {
      console.error("getPublicAvailableSlots failed:", error);
      return [];
    });
    daySlots = groupSlotsByDay(slots);
  }

  const title = selectedService
    ? `Domluvme si ${selectedService.name.toLowerCase()}.`
    : "Domluvme si termín.";
  const lead = selectedService
    ? "Vyber si volný termín — potvrzení přijde na e-mail."
    : "Nejdřív vyber, co potřebuješ, pak volný termín.";

  return (
    <section className="flex flex-1 flex-col bg-foreground text-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
        <Eyebrow className="text-background/50">Rezervace</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-md opacity-70 text-pretty">{lead}</p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {CATEGORY_OPTIONS.map(([value, label]) => (
            <Link
              key={value}
              href={`/rezervace?category=${value}`}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-colors",
                category === value
                  ? "border-transparent bg-background text-foreground"
                  : "border-background/30 hover:bg-background/10"
              )}
            >
              {label}
            </Link>
          ))}
        </div>

        {category && (
          <div className="flex w-full max-w-md flex-col gap-2">
            {servicesForCategory.map((service) => (
              <Link
                key={service.id}
                href={`/rezervace?category=${category}&service=${service.id}`}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors",
                  selectedService?.id === service.id
                    ? "border-transparent bg-background text-foreground"
                    : "border-background/30 hover:bg-background/10"
                )}
              >
                <div className="flex flex-col">
                  <span className="font-medium">{service.name}</span>
                  <span className="text-sm opacity-70">
                    {service.durationMinutes} min
                  </span>
                </div>
                {service.priceCents !== null && (
                  <span className="text-sm font-medium">
                    {formatPrice(service.priceCents)}
                  </span>
                )}
              </Link>
            ))}
            {servicesForCategory.length === 0 && (
              <p className="text-sm opacity-70">
                Momentálně tu nemám žádnou rezervovatelnou službu v téhle
                kategorii.
              </p>
            )}
          </div>
        )}

        {selectedService && (
          <div className="mt-2 w-full">
            <BookingWidget daySlots={daySlots} serviceTypeId={selectedService.id} />
          </div>
        )}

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
