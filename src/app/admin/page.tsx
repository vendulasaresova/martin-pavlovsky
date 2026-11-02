import Link from "next/link";
import {
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Users,
} from "lucide-react";

import { Eyebrow } from "@/components/ui/eyebrow";
import { Card, CardContent } from "@/components/ui/card";
import { Tile } from "@/components/ui/tile";
import {
  acknowledgeClientIntake,
  acknowledgeFreeBooking,
  acknowledgeSelfClaim,
} from "@/app/admin/clients/actions";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getEventsInRange } from "@/lib/db/queries/calendar";
import { listClientsForProvider } from "@/lib/db/queries/clients";
import { getPaymentsForProvider } from "@/lib/db/queries/payments";
import {
  formatLecturePrice,
  getLecturesForProvider,
  getRegistrationCountsForLectures,
} from "@/lib/db/queries/lectures";
import {
  getClientsNearGoalWeight,
  getFreeBookings,
  getPendingBookingPayments,
  getPendingBookingRefunds,
  getProviderAssignmentsOverview,
  getRecentClientIntakes,
  getRecentSelfClaims,
} from "@/lib/db/queries/admin-dashboard";
import { buildAttentionItems } from "@/lib/db/queries/attention";
import {
  dateKeyLocal,
  formatCzechDate,
  formatCzechShortDate,
  formatCzechTime,
  formatLectureWhen,
  shiftDateString,
  todayDateString,
} from "@/lib/date";

// --- small formatting helpers (page-local, same convention as the payments
// page's StatBlock / the client dashboard's HeroStat) ---

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 10) return "Dobré ráno";
  if (hour < 18) return "Dobrý den";
  return "Dobrý večer";
}

function formatPrice(cents: number, currency = "CZK") {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

// Czech count-dependent plural: 1 / 2–4 / 0 & 5+.
function plural(n: number, forms: [string, string, string]) {
  if (n === 1) return forms[0];
  if (n >= 2 && n <= 4) return forms[1];
  return forms[2];
}

export default async function AdminDashboardPage() {
  const provider = await getCurrentProvider();
  const now = new Date();
  const todayStr = todayDateString();

  // Rolling 7-day window from today — the dashboard's "nejbližší doba",
  // deliberately not the Mon–Ne calendar week the /admin/calendar grid uses.
  const rangeStart = new Date(`${todayStr}T00:00:00`);
  const rangeEnd = new Date(`${shiftDateString(todayStr, 7)}T23:59:59.999`);

  const [
    events,
    clients,
    payments,
    assignments,
    intakes,
    selfClaims,
    freeBookings,
    lectures,
    nearGoal,
    pendingBookingPayments,
    pendingBookingRefunds,
  ] = await Promise.all([
    getEventsInRange(provider.id, rangeStart, rangeEnd),
    listClientsForProvider(provider.id),
    getPaymentsForProvider(provider.id),
    getProviderAssignmentsOverview(provider.id),
    getRecentClientIntakes(provider.id),
    getRecentSelfClaims(provider.id),
    getFreeBookings(provider.id),
    getLecturesForProvider(provider.id),
    getClientsNearGoalWeight(provider.id),
    getPendingBookingPayments(provider.id),
    getPendingBookingRefunds(provider.id),
  ]);
  const registrationCounts = await getRegistrationCountsForLectures(
    lectures.map((lecture) => lecture.id)
  );

  // --- schedule ---
  const liveEvents = events.filter((event) => event.status !== "cancelled");
  const todayEvents = liveEvents.filter(
    (event) => dateKeyLocal(event.startsAt) === todayStr
  );
  const upcomingEvents = liveEvents
    .filter((event) => dateKeyLocal(event.startsAt) > todayStr)
    .slice(0, 6);
  const todaySessions = todayEvents.filter((event) => event.clientName).length;
  const weekSessions = liveEvents.filter((event) => event.clientName).length;

  // --- billing ---
  const activeClients = clients.filter((client) =>
    client.assignments.some((a) => a.status === "active")
  ).length;

  const succeededPayments = payments.filter((p) => p.status === "succeeded");
  const monthPayments = succeededPayments.filter((p) => {
    const d = new Date(p.paidAt ?? p.createdAt);
    return (
      d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    );
  });
  const monthCents = monthPayments.reduce((sum, p) => sum + p.amountCents, 0);

  const unpaidAssignments = assignments.filter(
    (a) => a.priceCents != null && !a.paidAt
  );
  const unpaidCents = unpaidAssignments.reduce(
    (sum, a) => sum + (a.priceCents ?? 0),
    0
  );

  // --- "Vyžaduje pozornost" feed — shared with the sidebar's badge
  // (admin-sidebar.tsx via AdminLayout), see attention.ts's own comment on
  // why that's a pure builder called from both places instead of two
  // separate copies of this logic.
  const attention = buildAttentionItems({
    intakes,
    selfClaims,
    freeBookings,
    assignments,
    nearGoal,
    lectures,
    registrationCounts,
    pendingBookingPayments,
    pendingBookingRefunds,
    now,
    rangeEnd,
  });

  const shownAttention = attention.slice(0, 10);
  const hiddenAttention = attention.length - shownAttention.length;

  // --- upcoming published lectures ---
  const upcomingLectures = lectures
    .filter((lecture) => lecture.isPublished && lecture.startsAt > now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
    .slice(0, 3);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <Eyebrow>Přehled</Eyebrow>
        <h1 className="text-2xl font-medium tracking-tight">
          {greeting(now)}, {provider.name.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">{formatCzechDate(todayStr)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile title="Aktivní klienti" icon={Users} href="/admin/clients">
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {activeClients}
          </span>
          <span className="text-xs text-muted-foreground">
            z {clients.length} celkem
          </span>
        </Tile>
        <Tile title="Sezení příštích 7 dní" icon={CalendarDays} href="/admin/calendar">
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {weekSessions}
          </span>
          <span className="text-xs text-muted-foreground">{todaySessions} dnes</span>
        </Tile>
        <Tile title="Přijato tento měsíc" icon={Banknote} href="/admin/payments">
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {formatPrice(monthCents)}
          </span>
          <span className="text-xs text-muted-foreground">
            {monthPayments.length}{" "}
            {plural(monthPayments.length, ["platba", "platby", "plateb"])}
          </span>
        </Tile>
        <Tile title="Nezaplaceno" icon={CreditCard} href="/admin/payments">
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {unpaidCents > 0 ? formatPrice(unpaidCents) : "—"}
          </span>
          <span className="text-xs text-muted-foreground">
            {unpaidAssignments.length}{" "}
            {plural(unpaidAssignments.length, ["služba", "služby", "služeb"])}
          </span>
        </Tile>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight">
              Dnešní program
              {todayEvents.length > 0 && (
                <span className="ml-1.5 font-normal text-muted-foreground">
                  · {todayEvents.length}
                </span>
              )}
            </h2>
            <Link
              href="/admin/calendar"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Kalendář
            </Link>
          </div>

          {todayEvents.length > 0 ? (
            <Card elevated>
              <CardContent className="divide-y divide-border">
                {todayEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-baseline gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="w-24 shrink-0 text-sm tabular-nums text-muted-foreground">
                      {formatCzechTime(event.startsAt)}–
                      {formatCzechTime(event.endsAt)}
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">
                        {event.clientName ?? "Blokace"}
                      </span>
                      {event.serviceName && (
                        <span className="truncate text-xs text-muted-foreground">
                          {event.serviceName}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <Card elevated>
              <CardContent className="text-sm text-muted-foreground">
                Dnes nemáš naplánované žádné sezení.
              </CardContent>
            </Card>
          )}

          {upcomingEvents.length > 0 && (
            <>
              <h3 className="mt-1 text-sm font-medium text-muted-foreground">
                Další dny
              </h3>
              <Card elevated>
                <CardContent className="divide-y divide-border">
                  {upcomingEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-baseline gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <span className="w-28 shrink-0 text-sm tabular-nums text-muted-foreground">
                        {formatCzechShortDate(event.startsAt)}
                      </span>
                      <span className="w-12 shrink-0 text-sm tabular-nums text-muted-foreground">
                        {formatCzechTime(event.startsAt)}
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium">
                          {event.clientName ?? "Blokace"}
                        </span>
                        {event.serviceName && (
                          <span className="truncate text-xs text-muted-foreground">
                            {event.serviceName}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            Vyžaduje pozornost
            {attention.length > 0 && (
              // Same red pill as the sidebar badge (admin-sidebar.tsx) —
              // this section is the one the sidebar badge is a shortcut
              // to, so both should read as equally urgent instead of this
              // one being a plain muted count like "Dnešní program · 1".
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-medium text-white">
                {attention.length}
              </span>
            )}
          </h2>

          {shownAttention.length > 0 ? (
            <Card elevated>
              <CardContent className="divide-y divide-border">
                {shownAttention.map((item) => {
                  // The kinds of attention item with no state change that
                  // naturally resolves them — a paid booking clears itself
                  // once it's paid, these need an explicit "Hotovo", so
                  // they're not just a plain row-is-a-Link like the rest.
                  const dismiss = item.intakeClientId
                    ? {
                        id: item.intakeClientId,
                        action: acknowledgeClientIntake,
                        label: "Označit dotazník jako vyřízený",
                      }
                    : item.selfClaimClientId
                      ? {
                          id: item.selfClaimClientId,
                          action: acknowledgeSelfClaim,
                          label: "Odkliknout nový přístup",
                        }
                      : item.freeBookingEventId
                        ? {
                            id: item.freeBookingEventId,
                            action: acknowledgeFreeBooking,
                            label: "Odkliknout rezervaci zdarma",
                          }
                        : null;

                  return dismiss ? (
                    <div
                      key={item.key}
                      className="group flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <Link
                        href={item.href}
                        className="flex min-w-0 flex-1 items-start gap-3"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
                          <item.icon className="size-4" strokeWidth={1.5} />
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-sm font-medium group-hover:underline">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {item.detail}
                          </span>
                        </span>
                      </Link>
                      <form action={dismiss.action.bind(null, dismiss.id)}>
                        <button
                          type="submit"
                          title="Hotovo"
                          aria-label={dismiss.label}
                          className="flex size-7 shrink-0 items-center justify-center self-center rounded-full text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <Check className="size-4" strokeWidth={2} />
                        </button>
                      </form>
                    </div>
                  ) : (
                    <Link
                      key={item.key}
                      href={item.href}
                      className="group flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-chip-foreground">
                        <item.icon className="size-4" strokeWidth={1.5} />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium group-hover:underline">
                          {item.title}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.detail}
                        </span>
                      </span>
                      <ChevronRight className="ml-auto size-4 shrink-0 self-center text-muted-foreground/50" />
                    </Link>
                  );
                })}
                {hiddenAttention > 0 && (
                  <p className="py-2.5 text-xs text-muted-foreground last:pb-0">
                    + {hiddenAttention} {plural(hiddenAttention, ["další", "další", "dalších"])}
                  </p>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card elevated>
              <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 shrink-0" strokeWidth={1.5} />
                Nic nečeká — máš hotovo.
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      {upcomingLectures.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-tight">
              Nadcházející přednášky
            </h2>
            <Link
              href="/admin/lectures"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Vše
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            {upcomingLectures.map((lecture) => (
              <Link key={lecture.id} href={`/admin/lectures/${lecture.id}`}>
                <Card elevated interactive>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{lecture.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {formatLectureWhen(lecture.startsAt, lecture.endsAt)} ·{" "}
                        {lecture.location}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">
                        {registrationCounts.get(lecture.id) ?? 0} přihlášeno
                      </span>
                      <span className="text-sm font-medium tabular-nums">
                        {formatLecturePrice(lecture.priceCents)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
