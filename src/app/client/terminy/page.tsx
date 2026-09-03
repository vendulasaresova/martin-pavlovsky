import { BookingSheet } from "@/components/client/booking-sheet";
import { EventList } from "@/components/client/event-row";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getPublicAvailableSlots } from "@/lib/db/queries/availability";
import {
  getPastEventsForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import { getBookableServices } from "@/lib/db/queries/services";
import { groupSlotsByDay } from "@/lib/booking-slots";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-lg font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

export default async function ClientTerminyPage() {
  const client = await getCurrentClient();
  const [upcomingEvents, pastEvents, bookableServices, availableSlots] = await Promise.all([
    getUpcomingEventsForClient(client.id),
    getPastEventsForClient(client.id),
    getBookableServices(),
    getPublicAvailableSlots().catch((error) => {
      console.error("getPublicAvailableSlots failed:", error);
      return [];
    }),
  ]);
  const services = bookableServices.map((s) => ({
    id: s.id,
    name: s.name,
    priceCents: s.priceCents,
    currency: "CZK",
  }));
  const daySlots = groupSlotsByDay(availableSlots);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Termíny
        </h1>
        <BookingSheet services={services} daySlots={daySlots} />
      </div>

      <section className="flex flex-col gap-4">
        <SectionLabel>Plán</SectionLabel>
        {upcomingEvents.length === 0 ? (
          <Card className="rounded-2xl border-dashed">
            <CardContent className="text-sm text-muted-foreground">
              Zatím nemáš naplánovaný žádný termín.
            </CardContent>
          </Card>
        ) : (
          <EventList events={upcomingEvents} />
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Historie</SectionLabel>
        {pastEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground">Zatím žádná proběhlá návštěva.</p>
        ) : (
          <EventList events={pastEvents} />
        )}
      </section>
    </div>
  );
}
