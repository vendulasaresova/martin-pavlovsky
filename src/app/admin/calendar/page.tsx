import Link from "next/link";

import { AvailabilityPanel } from "@/components/admin/availability-panel";
import { WeekCalendar } from "@/components/admin/week-calendar";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import {
  getActiveAssignmentsForProvider,
  getEventsForWeek,
} from "@/lib/db/queries/calendar";
import { getAvailabilityWindows } from "@/lib/db/queries/availability";
import {
  formatCzechDayMonth,
  getWeekRange,
  shiftDateString,
  todayDateString,
} from "@/lib/date";

export default async function AdminCalendarPage({
  searchParams,
}: PageProps<"/admin/calendar">) {
  const { week: weekParam, error } = await searchParams;
  const provider = await getCurrentProvider();

  const { monday, days, start, end } = getWeekRange(
    typeof weekParam === "string" ? weekParam : undefined
  );

  const [events, assignments] = await Promise.all([
    getEventsForWeek(provider.id, start, end),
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
        <p className="text-sm text-muted-foreground">
          <Link href={`/admin/calendar?week=${shiftDateString(monday, -7)}`} className="hover:underline">
            ← Předchozí týden
          </Link>
          {" · "}
          <Link href="/admin/calendar" className="hover:underline">
            Tento týden
          </Link>
          {" · "}
          <Link href={`/admin/calendar?week=${shiftDateString(monday, 7)}`} className="hover:underline">
            Další týden →
          </Link>
        </p>
        <h1 className="text-2xl font-medium tracking-tight">
          {formatCzechDayMonth(new Date(`${days[0]}T00:00:00`))} –{" "}
          {formatCzechDayMonth(new Date(`${days[6]}T00:00:00`))}
        </h1>
      </div>

      {typeof error === "string" && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <WeekCalendar
          week={monday}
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
