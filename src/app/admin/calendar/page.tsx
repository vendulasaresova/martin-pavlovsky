import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import Link from "next/link";

import { AvailabilityPanel } from "@/components/admin/availability-panel";
import { ErrorBanner } from "@/components/admin/error-banner";
import { WeekCalendar } from "@/components/admin/week-calendar";
import { Button } from "@/components/ui/button";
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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <div className="flex items-center gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            render={
              <Link
                href={`/admin/calendar?start=${shiftDateString(windowStart, -7)}`}
                aria-label="O týden zpět"
              />
            }
          >
            <ChevronsLeft />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            render={
              <Link
                href={`/admin/calendar?start=${shiftDateString(windowStart, -2)}`}
                aria-label="O 2 dny zpět"
              />
            }
          >
            <ChevronLeft />
          </Button>
          <Button size="sm" variant="outline" render={<Link href="/admin/calendar" />}>
            Dnes
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            render={
              <Link
                href={`/admin/calendar?start=${shiftDateString(windowStart, 2)}`}
                aria-label="O 2 dny vpřed"
              />
            }
          >
            <ChevronRight />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            render={
              <Link
                href={`/admin/calendar?start=${shiftDateString(windowStart, 7)}`}
                aria-label="O týden vpřed"
              />
            }
          >
            <ChevronsRight />
          </Button>
        </div>
        <h1 className="mt-1 text-2xl font-medium tracking-tight">
          {formatCzechDayMonth(new Date(`${days[0]}T00:00:00`))} –{" "}
          {formatCzechDayMonth(new Date(`${days[6]}T00:00:00`))}
        </h1>
      </div>

      <ErrorBanner />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <WeekCalendar
          windowStart={windowStart}
          days={days}
          events={events}
          assignments={assignments}
          todayDateStr={todayDateString()}
        />
        <AvailabilityPanel windows={availabilityWindows} loadError={availabilityError} />
      </div>
    </div>
  );
}
