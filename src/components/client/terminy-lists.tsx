"use client";

import type { ReactNode } from "react";

import { CategoryFilter, useCategoryFilter } from "@/components/category-filter";
import { EventRow, type ClientEvent } from "@/components/client/event-row";
import { ShowMoreList } from "@/components/show-more-list";
import { Card, CardContent } from "@/components/ui/card";

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-lg font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

// Termíny's two lists under one category filter — same chips and same
// "Proběhlé" treatment (greyed out, latest three, the rest behind a button)
// as the admin's client detail (ClientMeetingsPanel).
export function TerminyLists({
  upcomingEvents,
  pastEvents,
}: {
  upcomingEvents: ClientEvent[];
  pastEvents: ClientEvent[];
}) {
  const categoryFilter = useCategoryFilter();
  const upcoming = upcomingEvents.filter((e) => categoryFilter.matches(e.serviceCategory));
  const past = pastEvents.filter((e) => categoryFilter.matches(e.serviceCategory));
  const hasAny = upcomingEvents.length + pastEvents.length > 0;

  return (
    <>
      {hasAny && (
        <CategoryFilter active={categoryFilter.active} onToggle={categoryFilter.toggle} />
      )}

      <section className="flex flex-col gap-4">
        <SectionLabel>Naplánované</SectionLabel>
        {upcoming.length === 0 ? (
          <Card className="rounded-2xl border-dashed">
            <CardContent className="text-sm text-muted-foreground">
              {upcomingEvents.length === 0
                ? "Zatím nemáš naplánovaný žádný termín."
                : "Žádný naplánovaný termín v této kategorii."}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {upcoming.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionLabel>Proběhlé</SectionLabel>
        {past.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {pastEvents.length === 0
              ? "Zatím žádná proběhlá návštěva."
              : "Žádný proběhlý termín v této kategorii."}
          </p>
        ) : (
          <ShowMoreList
            items={past}
            renderItem={(event) => <EventRow key={event.id} event={event} faded />}
          />
        )}
      </section>
    </>
  );
}
