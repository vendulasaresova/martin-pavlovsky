import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import Link from "next/link";

import { ErrorBanner } from "@/components/admin/error-banner";
import { WeekCalendar } from "@/components/admin/week-calendar";
import { IconButton } from "@/design-system/atoms/icon-button";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  getActiveAssignmentsForProvider,
  getEventsInRange,
} from "@/lib/db/queries/calendar";
import { getAvailabilityWindows } from "@/lib/db/queries/availability";
import {
  formatCzechDayMonth,
  getCalendarWindow,
  shiftDateString,
  todayDateString,
} from "@/lib/date";
import { LinkButton } from "@/design-system/atoms/link-button";
import { PageContainer } from "@/design-system/layout/page-container";

export default async function AdminCalendarPage({
  searchParams,
}: PageProps<"/admin/calendar">) {
  const { start: startParam } = await searchParams;
  const provider = await getCurrentProvider();

  const { windowStart, days, start, end } = getCalendarWindow(
    typeof startParam === "string" ? startParam : undefined
  );

  const [events, assignments] = await Promise.all([
    getEventsInRange(provider.id, start, end),
    getActiveAssignmentsForProvider(provider.id),
  ]);

  let availabilityWindows: Awaited<ReturnType<typeof getAvailabilityWindows>> = [];
  let availabilityError: string | null = null;
  try {
    availabilityWindows = await getAvailabilityWindows(provider.id);
  } catch (e) {
    console.error("getAvailabilityWindows failed:", e);
    availabilityError =
      "Tabulka dostupnosti není v databázi dostupná — zkontroluj, že proběhla migrace (npx drizzle-kit migrate) a že se u Supabase načetla schema cache (Settings → API → Reload schema).";
  }

  return (
    <PageContainer>
      <div>
        <div className="flex items-center gap-1">
          <IconButton
            size="sm"
            aria-label="O týden zpět"
            nativeButton={false}
            render={<Link href={`/admin/calendar?start=${shiftDateString(windowStart, -7)}`} />}
          >
            <ChevronsLeft />
          </IconButton>
          <IconButton
            size="sm"
            aria-label="O 2 dny zpět"
            nativeButton={false}
            render={<Link href={`/admin/calendar?start=${shiftDateString(windowStart, -2)}`} />}
          >
            <ChevronLeft />
          </IconButton>
          <LinkButton href="/admin/calendar" size="sm" variant="outline">
            Dnes
          </LinkButton>
          <IconButton
            size="sm"
            aria-label="O 2 dny vpřed"
            nativeButton={false}
            render={<Link href={`/admin/calendar?start=${shiftDateString(windowStart, 2)}`} />}
          >
            <ChevronRight />
          </IconButton>
          <IconButton
            size="sm"
            aria-label="O týden vpřed"
            nativeButton={false}
            render={<Link href={`/admin/calendar?start=${shiftDateString(windowStart, 7)}`} />}
          >
            <ChevronsRight />
          </IconButton>
        </div>
        <h1 className="text-h1 mt-1">
          {formatCzechDayMonth(new Date(`${days[0]}T00:00:00`))} –{" "}
          {formatCzechDayMonth(new Date(`${days[6]}T00:00:00`))}
        </h1>
      </div>

      <ErrorBanner />

      <WeekCalendar
        windowStart={windowStart}
        days={days}
        events={events}
        assignments={assignments}
        todayDateStr={todayDateString()}
        availabilityWindows={availabilityWindows}
        availabilityError={availabilityError}
      />
    </PageContainer>
  );
}
