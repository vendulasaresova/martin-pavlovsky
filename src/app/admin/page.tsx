import {
  Banknote,
  CalendarDays,
  Check,
  CreditCard,
  Users,
} from "lucide-react";

import { Tile } from "@/design-system/molecules/tile";
import {
  acknowledgeClientIntake,
  acknowledgeFreeBooking,
  acknowledgeSelfClaim,
} from "@/app/admin/clients/actions";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getEventsInRange } from "@/lib/db/queries/calendar";
import { listClientsForProvider } from "@/lib/db/queries/clients";
import { getPaymentsForProvider, getPendingAssignmentOrders } from "@/lib/db/queries/payments";
import {
  getLecturesForProvider,
  getRegistrationCountsForLectures,
} from "@/lib/db/queries/lectures";
import {
  getClientsNearGoalWeight,
  getDraftPlans,
  getFreeBookings,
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
  shiftDateString,
  todayDateString,
} from "@/lib/date";
import { IconChip } from "@/design-system/atoms/icon-chip";
import { PageHeader } from "@/design-system/layout/page-header";
import { SectionHeader } from "@/design-system/molecules/section-header";
import { ItemList, ListItem } from "@/design-system/molecules/list-item";
import { IconButton } from "@/design-system/atoms/icon-button";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { LectureListItem } from "@/components/admin/lecture-list-item";
import { Stat } from "@/design-system/molecules/stat";
import { formatPrice } from "@/lib/price";
import { getPendingVoucherPayments } from "@/lib/db/queries/gift-vouchers";
import { PageContainer } from "@/design-system/layout/page-container";

// --- small formatting helpers (page-local, same convention as the payments
// page's StatBlock / the client dashboard's HeroStat) ---

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 10) return "Dobré ráno";
  if (hour < 18) return "Dobrý den";
  return "Dobrý večer";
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
  // "Další dny" below wants to always show a handful of upcoming events, not
  // just whatever happens to fall in the next 7 days, so fetch further out
  // than the stat tile and "attention" feed above (still scoped to rangeEnd).
  const upcomingFetchEnd = new Date(`${shiftDateString(todayStr, 60)}T23:59:59.999`);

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
    pendingOrders,
    pendingBookingRefunds,
    pendingVoucherPayments,
    draftPlans,
  ] = await Promise.all([
    getEventsInRange(provider.id, rangeStart, upcomingFetchEnd),
    listClientsForProvider(provider.id),
    getPaymentsForProvider(provider.id),
    getProviderAssignmentsOverview(provider.id),
    getRecentClientIntakes(provider.id),
    getRecentSelfClaims(provider.id),
    getFreeBookings(provider.id),
    getLecturesForProvider(provider.id),
    getClientsNearGoalWeight(provider.id),
    getPendingAssignmentOrders(provider.id),
    getPendingBookingRefunds(provider.id),
    getPendingVoucherPayments(provider.id),
    getDraftPlans(provider.id),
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
    .slice(0, 5);
  const todaySessions = todayEvents.filter((event) => event.clientName).length;
  // Bounded to the original 7-day rangeEnd, unlike upcomingEvents above —
  // liveEvents now reaches out to upcomingFetchEnd (60 days).
  const weekSessions = liveEvents.filter(
    (event) => event.clientName && event.startsAt <= rangeEnd
  ).length;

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

  // Same objednávky (and the same rule) as "Čeká na platbu" in the feed
  // below and on the Platby page, see lib/order-payment.ts.
  const unpaidOrders = pendingOrders.filter((o) => o.amountCents > 0);
  const unpaidCents = unpaidOrders.reduce((sum, o) => sum + o.amountCents, 0);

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
    pendingOrders,
    pendingBookingRefunds,
    pendingVoucherPayments,
    draftPlans,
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
    <PageContainer>
      <PageHeader
        eyebrow="Přehled"
        title={`${greeting(now)}, ${provider.name.split(" ")[0]}`}
        description={formatCzechDate(todayStr)}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile title="Aktivní klienti" icon={Users} href="/admin/clients">
          <Stat value={activeClients} label={`z ${clients.length} celkem`} />
        </Tile>
        <Tile title="Sezení příštích 7 dní" icon={CalendarDays} href="/admin/calendar">
          <Stat value={weekSessions} label={`${todaySessions} dnes`} />
        </Tile>
        <Tile title="Přijato tento měsíc" icon={Banknote} href="/admin/payments">
          <Stat
            value={formatPrice(monthCents)}
            label={`${monthPayments.length} ${plural(monthPayments.length, ["platba", "platby", "plateb"])}`}
          />
        </Tile>
        <Tile title="Čeká na platbu" icon={CreditCard} href="/admin/payments">
          <Stat
            value={unpaidCents > 0 ? formatPrice(unpaidCents) : "—"}
            label={`${unpaidOrders.length} ${plural(unpaidOrders.length, ["objednávka", "objednávky", "objednávek"])}`}
          />
        </Tile>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section className="flex flex-col gap-4">
          <SectionHeader
            title={
              <>
                Dnešní program
                {todayEvents.length > 0 && (
                  <span className="ml-1.5 font-normal text-muted-foreground">
                    · {todayEvents.length}
                  </span>
                )}
              </>
            }
            link={{ href: "/admin/calendar", label: "Kalendář" }}
          />

          {todayEvents.length > 0 ? (
            <ItemList variant="divided">
              {todayEvents.map((event) => (
                <ListItem
                  key={event.id}
                  leading={
                    <span className="w-24 shrink-0 text-sm tabular-nums text-muted-foreground">
                      {formatCzechTime(event.startsAt)}–{formatCzechTime(event.endsAt)}
                    </span>
                  }
                  title={event.clientName ?? "Blokace"}
                  description={event.serviceName}
                />
              ))}
            </ItemList>
          ) : (
            <EmptyState>Dnes nemáš naplánované žádné sezení.</EmptyState>
          )}

          {upcomingEvents.length > 0 && (
            <>
              <h3 className="mt-1 text-h4 text-muted-foreground">
                Další dny
              </h3>
              <ItemList variant="divided">
                {upcomingEvents.map((event) => (
                  <ListItem
                    key={event.id}
                    leading={
                      <span className="w-40 shrink-0 text-sm tabular-nums text-muted-foreground">
                        {formatCzechShortDate(event.startsAt)} · {formatCzechTime(event.startsAt)}
                      </span>
                    }
                    title={event.clientName ?? "Blokace"}
                    description={event.serviceName}
                  />
                ))}
              </ItemList>
            </>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-h2 flex items-center gap-2">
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
            <ItemList variant="divided">
              {shownAttention.map((item) => {
                // The kinds of attention item with no state change that
                // naturally resolves them — a paid booking clears itself
                // once it's paid, these need an explicit "Hotovo", so
                // they get a dismiss button next to the row's link.
                const dismiss = item.intakeClientId
                  ? {
                      id: item.intakeClientId,
                      action: acknowledgeClientIntake,
                      label: "Označit vstupní anamnézu jako vyřízenou",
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

                return (
                  <ListItem
                    key={item.key}
                    href={item.href}
                    leading={
                      <IconChip size="sm">
                        <item.icon className="size-4" strokeWidth={1.5} />
                      </IconChip>
                    }
                    title={item.title}
                    description={item.detail}
                    trailing={
                      dismiss && (
                        <form action={dismiss.action.bind(null, dismiss.id)}>
                          <IconButton type="submit" size="sm" aria-label={dismiss.label} title="Hotovo">
                            <Check strokeWidth={2} />
                          </IconButton>
                        </form>
                      )
                    }
                  />
                );
              })}
              {hiddenAttention > 0 && (
                <li className="py-3 text-xs text-muted-foreground">
                  + {hiddenAttention} {plural(hiddenAttention, ["další", "další", "dalších"])}
                </li>
              )}
            </ItemList>
          ) : (
            <EmptyState>Nic nečeká, máš hotovo.</EmptyState>
          )}
        </section>
      </div>

      {upcomingLectures.length > 0 && (
        <section className="flex flex-col gap-4">
          <SectionHeader
            title="Nadcházející přednášky"
            link={{ href: "/admin/lectures", label: "Vše" }}
          />
          <ItemList variant="divided">
            {upcomingLectures.map((lecture) => (
              <LectureListItem
                key={lecture.id}
                lecture={lecture}
                registrations={registrationCounts.get(lecture.id) ?? 0}
              />
            ))}
          </ItemList>
        </section>
      )}
    </PageContainer>
  );
}
