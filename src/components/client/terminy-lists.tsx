"use client";

import { CalendarPlus } from "lucide-react";
import type { ReactNode } from "react";

import { EventRow, type ClientEvent } from "@/components/client/event-row";
import { ShowMoreList } from "@/design-system/molecules/show-more-list";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { ItemList } from "@/design-system/molecules/list-item";

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-h2 text-foreground">
      {children}
    </h2>
  );
}

// Termíny's lists (naplánované, proběhlé, zrušené) — same
// "Proběhlé" treatment (greyed out, latest three, the rest behind a button)
// as the admin's client detail (ClientMeetingsPanel).
export function TerminyLists({
  upcomingEvents,
  pastEvents,
  cancelledEvents,
}: {
  upcomingEvents: ClientEvent[];
  pastEvents: ClientEvent[];
  cancelledEvents: ClientEvent[];
}) {
  return (
    <>
      <section className="flex flex-col gap-4">
        <SectionLabel>Naplánované</SectionLabel>
        {upcomingEvents.length === 0 ? (
          <EmptyState
            variant="card"
            icon={<CalendarPlus strokeWidth={1.5} />}
            title="Žádný naplánovaný termín"
          >
            Až si domluvíš trénink, konzultaci nebo masáž, uvidíš ho tady.
          </EmptyState>
        ) : (
          <ItemList>
            {upcomingEvents.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ItemList>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Proběhlé</SectionLabel>
        {pastEvents.length === 0 ? (
          <EmptyState>
            Zatím žádná proběhlá návštěva.
          </EmptyState>
        ) : (
          <ShowMoreList
            history
            items={pastEvents}
            renderItem={(event) => <EventRow key={event.id} event={event} faded />}
            itemList="cards"
          />
        )}
      </section>

      {cancelledEvents.length > 0 && (
        <section className="flex flex-col gap-4">
          <SectionLabel>Zrušené</SectionLabel>
          <ShowMoreList
            history
            items={cancelledEvents}
            renderItem={(event) => <EventRow key={event.id} event={event} />}
            itemList="cards"
          />
        </section>
      )}
    </>
  );
}
