import type { Metadata } from "next";
import Link from "next/link";

import { BookingWidget, type DaySlots } from "@/components/booking/booking-widget";
import { Eyebrow } from "@/components/ui/eyebrow";
import { BOOKING_CATEGORY_LABELS, TRAINER_WHATSAPP_URL } from "@/lib/constants";
import {
  getPublicAvailableSlots,
  type BookingCategory,
} from "@/lib/db/queries/availability";
import { dateKeyLocal, formatCzechShortDate, formatCzechTime } from "@/lib/date";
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

const HEADING: Record<"all" | BookingCategory, { title: string; lead: string }> = {
  all: {
    title: "Domluvme si termín.",
    lead: "Vyber si, co potřebuješ, a pak volný termín — potvrzení přijde na e-mail.",
  },
  trenink: {
    title: "Domluvme si trénink.",
    lead: "Vyber si volný termín na trénink — potvrzení přijde na e-mail.",
  },
  vyziva: {
    title: "Domluvme si konzultaci.",
    lead: "Vyber si volný termín na konzultaci — potvrzení přijde na e-mail.",
  },
  regenerace: {
    title: "Domluvme si masáž.",
    lead: "Vyber si volný termín na masáž — potvrzení přijde na e-mail.",
  },
};

function isBookingCategory(value: string): value is BookingCategory {
  return value in BOOKING_CATEGORY_LABELS;
}

export default async function BookingPage({
  searchParams,
}: PageProps<"/rezervace">) {
  const { category: categoryParam } = await searchParams;
  const rawCategory = Array.isArray(categoryParam)
    ? categoryParam[0]
    : categoryParam;
  const category =
    rawCategory && isBookingCategory(rawCategory) ? rawCategory : undefined;

  // A DB/RPC hiccup shouldn't take the whole page down — degrade to the
  // widget's own "no slots" fallback instead of throwing through the render.
  const slots = await getPublicAvailableSlots({ category }).catch((error) => {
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
  const { title, lead } = HEADING[category ?? "all"];

  return (
    <section className="flex flex-1 flex-col bg-foreground text-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-6 py-16 text-center sm:py-20">
        <Eyebrow className="text-background/50">Rezervace</Eyebrow>
        <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-md opacity-70 text-pretty">{lead}</p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/rezervace"
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors",
              !category
                ? "border-transparent bg-background text-foreground"
                : "border-background/30 hover:bg-background/10"
            )}
          >
            Vše
          </Link>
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

        <div className="mt-2 w-full">
          <BookingWidget daySlots={daySlots} category={category} />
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
