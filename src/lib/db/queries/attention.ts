import {
  Banknote,
  CalendarHeart,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  Gift,
  GraduationCap,
  Target,
  UserPlus,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { Lecture } from "@/lib/db/queries/lectures";
import type {
  ClientNearGoalWeight,
  DraftPlan,
  FreeBooking,
  PendingBookingPayment,
  PendingBookingRefund,
  ProviderAssignmentOverview,
  RecentClientIntake,
  RecentSelfClaim,
} from "@/lib/db/queries/admin-dashboard";
import {
  getClientsNearGoalWeight,
  getDraftPlans,
  getFreeBookings,
  getPendingBookingPayments,
  getPendingBookingRefunds,
  getProviderAssignmentsOverview,
  getRecentClientIntakes,
  getRecentSelfClaims,
} from "@/lib/db/queries/admin-dashboard";
import { getPendingVoucherPayments, type PendingVoucherPayment } from "@/lib/db/queries/gift-vouchers";
import {
  getLecturesForProvider,
  getRegistrationCountsForLectures,
} from "@/lib/db/queries/lectures";
import {
  formatCzechDayMonth,
  formatCzechTime,
  formatLectureWhen,
  shiftDateString,
  todayDateString,
} from "@/lib/date";
import { formatPrice } from "@/lib/price";

export type AttentionItem = {
  key: string;
  icon: LucideIcon;
  title: string;
  detail: string;
  href: string;
  // Set on the kinds with no natural resolution of their own (a paid
  // booking clears itself once it's paid; a submitted intake just stays
  // submitted, a self-claimed account just stays claimed, a free booking
  // just stays booked) — the dashboard renders a dismiss button next to
  // whichever one is set, pointed at acknowledgeClientIntake /
  // acknowledgeSelfClaim / acknowledgeFreeBooking respectively.
  intakeClientId?: string;
  selfClaimClientId?: string;
  freeBookingEventId?: string;
};

function relativeDays(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "dnes";
  if (days === 1) return "včera";
  return `před ${days} dny`;
}

function formatWeight(kg: number) {
  return kg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 });
}

// The single source of truth for what the "Vyžaduje pozornost" feed
// contains — both the Přehled dashboard (which renders this list, see
// buildAttentionItems below) and the sidebar's little badge (which only
// needs its length, via getAttentionItems) have to agree on exactly the
// same items, or a badge count that didn't match the list it's a shortcut
// to would be worse than no badge at all.
type AttentionInputs = {
  intakes: RecentClientIntake[];
  selfClaims: RecentSelfClaim[];
  freeBookings: FreeBooking[];
  assignments: ProviderAssignmentOverview[];
  nearGoal: ClientNearGoalWeight[];
  lectures: Lecture[];
  registrationCounts: Map<string, number>;
  pendingBookingPayments: PendingBookingPayment[];
  pendingBookingRefunds: PendingBookingRefund[];
  pendingVoucherPayments: PendingVoucherPayment[];
  draftPlans: DraftPlan[];
  now: Date;
  rangeEnd: Date;
};

// Pure — takes data the caller already fetched (the Přehled dashboard
// needs most of these inputs for its own other sections anyway, like the
// "Nadcházející přednášky" list or the "Nezaplaceno" stat tile, so it
// builds this from what it already has rather than fetching everything a
// second time). getAttentionItems below is the fetch-it-yourself version,
// for a caller — the sidebar badge — that has none of this on hand.
export function buildAttentionItems(inputs: AttentionInputs): AttentionItem[] {
  const { intakes, selfClaims, freeBookings, assignments, nearGoal, lectures, registrationCounts, now, rangeEnd } =
    inputs;
  const attention: AttentionItem[] = [];

  for (const intake of intakes) {
    attention.push({
      key: `intake-${intake.clientId}`,
      icon: ClipboardCheck,
      title: intake.clientName,
      detail: `Vstupní anamnéza odeslána · ${relativeDays(intake.submittedAt)}`,
      href: `/admin/clients/${intake.clientId}/anamneza`,
      intakeClientId: intake.clientId,
    });
  }

  for (const booking of freeBookings) {
    const startsAt = new Date(booking.startsAt);
    attention.push({
      key: `free-booking-${booking.id}`,
      icon: CalendarHeart,
      title: booking.clientName,
      detail: `Nová rezervace zdarma · ${formatCzechDayMonth(startsAt)} ${formatCzechTime(startsAt)}`,
      href: `/admin/clients/${booking.clientId}?tab=setkani`,
      freeBookingEventId: booking.id,
    });
  }

  for (const claim of selfClaims) {
    attention.push({
      key: `self-claim-${claim.clientId}`,
      icon: UserPlus,
      title: claim.clientName,
      detail: `Založil/a si přístup sám/sama · ${relativeDays(claim.requestedAt)}`,
      href: `/admin/clients/${claim.clientId}`,
      selfClaimClientId: claim.clientId,
    });
  }

  for (const a of assignments) {
    if (a.status !== "active" || !a.paidAt) continue;
    // Only the cyclic nutrition-plan service — a reactive vyziva booking
    // (vstupní/kontrolní konzultace) is a one-off meeting and never gets a
    // jídelníček of its own, same rule the client's own Výživa tab uses
    // (admin/clients/[id]/page.tsx's vyzivaAssignments). Without this, every
    // paid consultation showed up here forever, with nothing that would
    // ever resolve it.
    if (a.category === "vyziva" && a.isCyclic && !a.hasNutritionPlan) {
      attention.push({
        key: `plan-${a.id}`,
        icon: UtensilsCrossed,
        title: a.clientName,
        detail: "Zaplacená výživa bez jídelníčku",
        href: `/admin/clients/${a.clientId}?tab=vyziva`,
      });
    }
  }

  // Trénink is checked per client, not per assignment — training plans are
  // a shared pool per client now (admin/clients/[id]/page.tsx's
  // allTrainingPlans), not scoped to which specific paid service funded
  // them. A client with Osobní trénink AND Tréninkový plán who already has
  // plans under either one is covered; this only flags someone whose
  // trenink assignments collectively have nothing.
  const treninkByClient = new Map<string, typeof assignments>();
  for (const a of assignments) {
    if (a.status !== "active" || !a.paidAt || a.category !== "trenink") continue;
    const existing = treninkByClient.get(a.clientId) ?? [];
    existing.push(a);
    treninkByClient.set(a.clientId, existing);
  }
  for (const [clientId, clientAssignments] of treninkByClient) {
    if (clientAssignments.some((a) => a.hasTrainingPlan)) continue;
    attention.push({
      key: `plan-trenink-${clientId}`,
      icon: Dumbbell,
      title: clientAssignments[0].clientName,
      detail: "Zaplacený trénink bez plánu",
      href: `/admin/clients/${clientId}?tab=trenink`,
    });
  }

  // Right after "bez jídelníčku / bez plánu": once Martin starts the plan
  // that item clears and this one takes over until he publishes it.
  for (const plan of inputs.draftPlans) {
    const nutrition = plan.kind === "nutrition";
    attention.push({
      key: `draft-plan-${plan.id}`,
      icon: nutrition ? UtensilsCrossed : Dumbbell,
      title: plan.clientName,
      detail: `${nutrition ? "Výživový" : "Tréninkový"} plán je koncept, klient ho nevidí · ${plan.title} · založen ${relativeDays(plan.createdAt)}`,
      href: nutrition
        ? `/admin/clients/${plan.clientId}/nutrition-plan/${plan.id}`
        : `/admin/clients/${plan.clientId}/training-plans/${plan.id}`,
    });
  }

  for (const client of nearGoal) {
    attention.push({
      key: `near-goal-${client.clientId}`,
      icon: Target,
      title: client.clientName,
      detail: `Blíží se cílové hmotnosti · ${formatWeight(client.latestWeightKg)} kg`,
      href: `/admin/clients/${client.clientId}/anamneza`,
    });
  }

  for (const lecture of lectures) {
    if (!lecture.isPublished && lecture.startsAt > now) {
      attention.push({
        key: `lecture-draft-${lecture.id}`,
        icon: GraduationCap,
        title: lecture.title,
        detail: `Koncept · ${formatLectureWhen(lecture.startsAt, lecture.endsAt)}`,
        href: `/admin/lectures/${lecture.id}`,
      });
    } else if (
      lecture.isPublished &&
      lecture.startsAt >= now &&
      lecture.startsAt <= rangeEnd
    ) {
      const count = registrationCounts.get(lecture.id) ?? 0;
      attention.push({
        key: `lecture-soon-${lecture.id}`,
        icon: GraduationCap,
        title: lecture.title,
        detail: `Brzy · ${formatLectureWhen(lecture.startsAt, lecture.endsAt)} · ${count} přihlášeno`,
        href: `/admin/lectures/${lecture.id}`,
      });
    }
  }

  // > 0, not just != null — a free service (Úvodní setkání, price_cents 0)
  // is real money owed to nobody, and RecordPaymentDialog refuses an amount
  // of 0 anyway, so this item could never be resolved if it showed up here.
  const unpaidAssignments = assignments.filter(
    (a) => a.priceCents != null && a.priceCents > 0 && !a.paidAt
  );
  for (const a of [...unpaidAssignments].sort((x, y) =>
    x.status === y.status ? 0 : x.status === "active" ? -1 : 1
  )) {
    attention.push({
      key: `unpaid-${a.id}`,
      icon: CreditCard,
      title: a.clientName,
      detail: `Nezaplaceno · ${a.serviceName} · ${formatPrice(a.priceCents ?? 0, a.currency)}`,
      href: `/admin/clients/${a.clientId}?tab=objednavky`,
    });
  }

  for (const refund of inputs.pendingBookingRefunds) {
    attention.push({
      key: `refund-${refund.id}`,
      icon: Banknote,
      title: refund.clientName,
      detail: `Storno: vrátit ${refund.serviceName} · ${formatPrice(refund.refundCents, refund.currency)}`,
      href: `/admin/clients/${refund.clientId}?tab=setkani`,
    });
  }

  for (const pending of inputs.pendingBookingPayments) {
    attention.push({
      key: `booking-payment-${pending.id}`,
      icon: CreditCard,
      title: pending.clientName,
      detail: `Čeká na platbu · ${pending.serviceName} · ${formatPrice(pending.depositAmountCents, pending.currency)}`,
      href: `/admin/clients/${pending.clientId}?tab=setkani`,
    });
  }

  for (const voucher of inputs.pendingVoucherPayments) {
    attention.push({
      key: `voucher-payment-${voucher.id}`,
      icon: Gift,
      title: voucher.buyerName ?? voucher.code,
      detail: `Poukaz čeká na platbu · ${voucher.serviceName ?? voucher.code}${
        voucher.priceCents != null ? ` · ${formatPrice(voucher.priceCents)}` : ""
      }`,
      href: "/admin/poukazy",
    });
  }

  return attention;
}

// Self-contained version for a caller with none of the inputs on hand —
// the sidebar badge (AdminLayout), which runs on every admin page, not
// just /admin. Costs it its own extra round of these queries on every
// navigation; acceptable at this app's scale (one provider, local
// Postgres), not worth threading the dashboard's fetched data through the
// layout to avoid.
export async function getAttentionItems(providerId: string): Promise<AttentionItem[]> {
  const now = new Date();
  const todayStr = todayDateString();
  const rangeEnd = new Date(`${shiftDateString(todayStr, 7)}T23:59:59.999`);

  const [
    intakes,
    selfClaims,
    freeBookings,
    assignments,
    nearGoal,
    lectures,
    pendingBookingPayments,
    pendingBookingRefunds,
    pendingVoucherPayments,
    draftPlans,
  ] = await Promise.all([
    getRecentClientIntakes(providerId),
    getRecentSelfClaims(providerId),
    getFreeBookings(providerId),
    getProviderAssignmentsOverview(providerId),
    getClientsNearGoalWeight(providerId),
    getLecturesForProvider(providerId),
    getPendingBookingPayments(providerId),
    getPendingBookingRefunds(providerId),
    getPendingVoucherPayments(providerId),
    getDraftPlans(providerId),
  ]);
  const registrationCounts = await getRegistrationCountsForLectures(
    lectures.map((lecture) => lecture.id)
  );

  return buildAttentionItems({
    intakes,
    selfClaims,
    freeBookings,
    assignments,
    nearGoal,
    lectures,
    registrationCounts,
    pendingBookingPayments,
    pendingBookingRefunds,
    pendingVoucherPayments,
    draftPlans,
    now,
    rangeEnd,
  });
}
