import { BookingSheet } from "@/components/client/booking-sheet";
import { TerminyLists } from "@/components/client/terminy-lists";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getPastEventsForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import { getBookableServices } from "@/lib/db/queries/services";

export default async function ClientTerminyPage() {
  const client = await getCurrentClient();
  const [upcomingEvents, pastEvents, bookableServices] = await Promise.all([
    getUpcomingEventsForClient(client.id),
    // Enough history for the "Zobrazit další" toggle to be worth having.
    getPastEventsForClient(client.id, 100),
    getBookableServices(),
  ]);
  const services = bookableServices.map((s) => ({
    id: s.id,
    name: s.name,
    priceCents: s.priceCents,
    currency: "CZK",
    durationMinutes: s.durationMinutes,
  }));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Termíny
        </h1>
        <BookingSheet services={services} />
      </div>

      <TerminyLists upcomingEvents={upcomingEvents} pastEvents={pastEvents} />
    </div>
  );
}
