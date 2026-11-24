import { BookingSheet } from "@/components/client/booking-sheet";
import { TerminyLists } from "@/components/client/terminy-lists";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import {
  getCancelledEventsForClient,
  getPastEventsForClient,
  getUpcomingEventsForClient,
} from "@/lib/db/queries/client-dashboard";
import { getBookableServices } from "@/lib/db/queries/services";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function ClientTerminyPage() {
  const client = await getCurrentClient();
  const [upcomingEvents, allPastEvents, cancelledEvents, bookableServices] = await Promise.all([
    getUpcomingEventsForClient(client.id),
    // Enough history for the "Zobrazit další" toggle to be worth having.
    getPastEventsForClient(client.id, 100),
    getCancelledEventsForClient(client.id),
    getBookableServices(),
  ]);
  // Cancelled ones get their own section below, so "Proběhlé" only lists
  // visits that actually happened.
  const pastEvents = allPastEvents.filter((e) => e.status !== "cancelled");
  const services = bookableServices.map((s) => ({
    id: s.id,
    name: s.name,
    priceCents: s.priceCents,
    currency: "CZK",
    durationMinutes: s.durationMinutes,
  }));

  return (
    <PageContainer>
      <PageHeader
        title="Termíny"
        actions={
          <>
            <BookingSheet services={services} />
          </>
        }
      />

      <TerminyLists
        upcomingEvents={upcomingEvents}
        pastEvents={pastEvents}
        cancelledEvents={cancelledEvents}
      />
    </PageContainer>
  );
}
