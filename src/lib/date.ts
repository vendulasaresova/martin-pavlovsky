// Day boundaries computed with plain Date math, relying on the process
// running in Europe/Prague — src/instrumentation.ts pins TZ on the server
// (Vercel runs in UTC otherwise). Fine for a single-timezone solo
// practice. Revisit if that changes.

// Formatters that render an actual instant (an event's start, a slot) are
// pinned to Prague explicitly as well, so a time never depends on where the
// code runs (server, or a visitor's browser in another time zone). Not
// dateKeyLocal or the "YYYY-MM-DD"-string helpers: those pair with local
// midnights built via new Date("…T00:00:00") — including the booking
// calendar's own day cells in the browser — and must stay in the same
// (process-local) zone as them.
const TIME_ZONE = "Europe/Prague";

// Local-TZ calendar date as "YYYY-MM-DD". Deliberately not toISOString()
// (always UTC) — that silently returns the wrong date whenever local time
// is ahead of UTC (e.g. Europe/Prague local midnight is still "yesterday"
// in UTC for an hour or two), which every date-string helper below used to
// hit for exactly that reason.
export function dateKeyLocal(date: Date) {
  return date.toLocaleDateString("en-CA");
}

export function todayDateString() {
  return dateKeyLocal(new Date());
}

export function isValidDateString(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function getDayRange(dateString: string | undefined) {
  const date = dateString && isValidDateString(dateString) ? dateString : todayDateString();
  const start = new Date(`${date}T00:00:00`);
  const end = new Date(`${date}T23:59:59.999`);
  return { date, start, end };
}

export function shiftDateString(dateString: string, days: number) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + days);
  return dateKeyLocal(date);
}

// Monday of the week containing dateString (or today) — weeks run Po–Ne.
export function getMondayOfWeek(dateString?: string) {
  const date = dateString && isValidDateString(dateString) ? dateString : todayDateString();
  const d = new Date(`${date}T00:00:00`);
  const day = d.getDay(); // 0 = neděle … 6 = sobota
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return dateKeyLocal(d);
}

export function getWeekRange(weekParam: string | undefined) {
  const monday =
    weekParam && isValidDateString(weekParam)
      ? getMondayOfWeek(weekParam)
      : getMondayOfWeek();
  const days = Array.from({ length: 7 }, (_, i) => shiftDateString(monday, i));
  const start = new Date(`${monday}T00:00:00`);
  const end = new Date(`${days[6]}T23:59:59.999`);
  return { monday, days, start, end };
}

// How many days back from today the admin calendar grid's rolling window
// starts (see getCalendarWindow) — 2 back / 4 forward, so today sits in the
// 3rd column instead of jumping around the grid depending on the weekday.
export const CALENDAR_WINDOW_DAYS = 7;
export const CALENDAR_WINDOW_TODAY_OFFSET = 2;

// Rolling multi-day window for the admin calendar grid — unlike
// getWeekRange (Monday-anchored, used by the weekly training-schedule
// views), this is anchored directly on `startParam` so "today" can sit at a
// fixed column when no param is given, rather than always starting on a
// Monday.
export function getCalendarWindow(startParam: string | undefined) {
  const windowStart =
    startParam && isValidDateString(startParam)
      ? startParam
      : shiftDateString(todayDateString(), -CALENDAR_WINDOW_TODAY_OFFSET);
  const days = Array.from({ length: CALENDAR_WINDOW_DAYS }, (_, i) =>
    shiftDateString(windowStart, i)
  );
  const start = new Date(`${windowStart}T00:00:00`);
  const end = new Date(`${days[days.length - 1]}T23:59:59.999`);
  return { windowStart, days, start, end };
}

export function formatCzechDate(dateString: string) {
  const formatted = new Date(`${dateString}T00:00:00`).toLocaleDateString(
    "cs-CZ",
    { weekday: "long", day: "numeric", month: "long" }
  );
  // Only the first letter is capitalized in Czech (unlike CSS `capitalize`,
  // which would also uppercase the month name).
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatCzechTime(date: Date) {
  return date.toLocaleTimeString("cs-CZ", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
}

export function formatCzechDayMonth(date: Date) {
  return date.toLocaleDateString("cs-CZ", {
    day: "numeric",
    month: "long",
    timeZone: TIME_ZONE,
  });
}

export function formatCzechShortDate(date: Date) {
  const formatted = date.toLocaleDateString("cs-CZ", {
    weekday: "short",
    day: "numeric",
    month: "numeric",
    timeZone: TIME_ZONE,
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

// Short weekday label for a "YYYY-MM-DD" date string, e.g. "Po".
export function formatCzechWeekdayShort(dateString: string) {
  const formatted = new Date(`${dateString}T00:00:00`).toLocaleDateString(
    "cs-CZ",
    { weekday: "short" }
  );
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

// A lecture/workshop's endsAt is optional (unlike calendar_events, where
// it's required) — centralizes the "range vs. single point" branch so
// every place a lecture renders doesn't repeat its own null check.
export function formatLectureWhen(startsAt: Date, endsAt: Date | null) {
  const day = formatCzechDayMonth(startsAt);
  const start = formatCzechTime(startsAt);
  if (!endsAt) return `${day}, ${start}`;
  return `${day}, ${start}–${formatCzechTime(endsAt)}`;
}

// Shared by the dashboard's "Poslední návštěva" tile and EmptyScheduleCard
// (client/page.tsx) — both turn a completed event's daysAgo into the same
// Czech phrase.
export function formatDaysAgo(days: number) {
  if (days === 0) return "Dnes";
  if (days === 1) return "Včera";
  // "před" governs the instrumental case, which for "den" stays "dny" in
  // the plural no matter the count (unlike nominative, which splits into
  // dny/dní above 4) — "před 7 dní" would be a genitive/instrumental mix-up.
  return `Před ${days} dny`;
}
