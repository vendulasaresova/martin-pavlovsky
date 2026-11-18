import { createClient } from "@/lib/supabase/server";

export type PaymentRecord = {
  id: string;
  // Null for a dárkový poukaz payment (gift_voucher_id instead).
  assignmentId: string | null;
  amountCents: number;
  currency: string;
  status: "pending" | "succeeded" | "failed" | "canceled";
  isMock: boolean;
  stripeCheckoutSessionId: string | null;
  paidAt: string | null;
  createdAt: string;
};

const PAYMENT_COLUMNS = `id, assignmentId:assignment_id, amountCents:amount_cents,
   currency, status, isMock:is_mock, stripeCheckoutSessionId:stripe_checkout_session_id,
   paidAt:paid_at, createdAt:created_at`;

// The id of every client_service_assignments row that createClientBooking
// (client/actions.ts) auto-created for a single session — it already has
// its own calendar_events row tracking the deposit (date/time, 24h
// countdown, confirmBookingPayment), so anything treating "unpaid
// assignments" as a generic list of money owed needs to leave these out,
// or the same amount shows up twice: once as that booking, once as a
// contextless "balíček 1×" row with nothing to distinguish it.
async function getBookingTrackedAssignmentIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  providerId: string
): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("calendar_events")
    .select("assignmentId:assignment_id")
    .eq("provider_id", providerId)
    .not("deposit_amount_cents", "is", null)
    .not("assignment_id", "is", null)
    .returns<{ assignmentId: string }[]>();

  if (error) throw error;
  return new Set((data ?? []).map((r) => r.assignmentId));
}

// Actual definitions live in lib/payment-source-label.ts (a plain module,
// safe for "use client" components to import) — re-exported here so
// existing Server Component callers don't need to change their import path.
export { PAYMENT_STATUS, PAYMENT_STATUS_LABEL } from "@/lib/payment-source-label";

// Most recent payment row per assignment (one map entry per assignmentId,
// newest first) — used by the admin client detail page to show "poslední
// platba" next to the existing manual paid/unpaid toggle. RLS
// (payments_select_provider) already scopes this to the requesting
// provider's own clients.
export async function getLatestPaymentsByAssignment(
  assignmentIds: string[]
): Promise<Map<string, PaymentRecord>> {
  if (assignmentIds.length === 0) return new Map();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("payments")
    .select(PAYMENT_COLUMNS)
    .in("assignment_id", assignmentIds)
    .order("created_at", { ascending: false })
    .returns<PaymentRecord[]>();

  if (error) throw error;

  const latest = new Map<string, PaymentRecord>();
  for (const row of data ?? []) {
    if (row.assignmentId && !latest.has(row.assignmentId)) latest.set(row.assignmentId, row);
  }
  return latest;
}

// Billing overview across every client of the given provider — sorted
// newest first. RLS (payments_select_provider) already scopes rows to the
// provider's own clients; the assignment_id list below just picks out which
// of those to fetch display labels (client + service name) for, same
// two-step shape as getLatestPaymentsByAssignment.
export type PaymentWithClient = PaymentRecord & {
  clientId: string | null;
  clientName: string;
  serviceName: string;
  serviceCategory: string | null;
};

export async function getPaymentsForProvider(
  providerId: string
): Promise<PaymentWithClient[]> {
  const supabase = await createClient();

  const { data: assignmentRows, error: assignmentError } = await supabase
    .from("client_service_assignments")
    .select(
      `id, client:clients ( id, name ), serviceType:service_types ( name, category )`
    )
    .eq("provider_id", providerId)
    .returns<
      {
        id: string;
        client: { id: string; name: string } | null;
        serviceType: { name: string; category: string } | null;
      }[]
    >();

  if (assignmentError) throw assignmentError;

  const assignmentIds = (assignmentRows ?? []).map((a) => a.id);

  const labelsByAssignment = new Map(
    (assignmentRows ?? []).map((a) => [
      a.id,
      {
        clientId: a.client?.id ?? null,
        clientName: a.client?.name ?? "—",
        serviceName: a.serviceType?.name ?? "—",
        serviceCategory: a.serviceType?.category ?? null,
      },
    ])
  );

  const [{ data, error }, { data: voucherData, error: voucherError }] = await Promise.all([
    assignmentIds.length === 0
      ? Promise.resolve({ data: [] as PaymentRecord[], error: null })
      : supabase
          .from("payments")
          .select(PAYMENT_COLUMNS)
          .in("assignment_id", assignmentIds)
          .returns<PaymentRecord[]>(),
    // Paid dárkové poukazy (0102 migration): the buyer stands in for the
    // client, the voucher's service for the service. RLS
    // (payments_select_provider_voucher) scopes them to this provider.
    supabase
      .from("payments")
      .select(
        `${PAYMENT_COLUMNS}, voucher:gift_vouchers!inner ( code, buyerName:buyer_name, service:service_types ( name, category ) )`
      )
      .not("gift_voucher_id", "is", null)
      .returns<
        (PaymentRecord & {
          voucher: {
            code: string;
            buyerName: string | null;
            service: { name: string; category: string } | null;
          };
        })[]
      >(),
  ]);

  if (error) throw error;
  if (voucherError) throw voucherError;

  const assignmentPayments: PaymentWithClient[] = (data ?? []).map((row) => ({
    ...row,
    ...((row.assignmentId && labelsByAssignment.get(row.assignmentId)) || {
      clientId: null,
      clientName: "—",
      serviceName: "—",
      serviceCategory: null,
    }),
  }));
  const voucherPayments: PaymentWithClient[] = (voucherData ?? []).map(({ voucher, ...row }) => ({
    ...row,
    clientId: null,
    clientName: voucher.buyerName ?? `Poukaz ${voucher.code}`,
    serviceName: `Dárkový poukaz: ${voucher.service?.name ?? "služba"}`,
    serviceCategory: voucher.service?.category ?? null,
  }));

  return [...assignmentPayments, ...voucherPayments].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export type BookingOrder = {
  id: string;
  clientId: string | null;
  clientName: string;
  serviceName: string;
  startsAt: string;
  createdAt: string;
  status: string;
  currency: string;
  depositAmountCents: number;
  cashRemainderCents: number | null;
  paidAt: string | null;
  refundCents: number | null;
  refundResolvedAt: string | null;
};

// Every booking made through createClientBooking (client/actions.ts) that
// needed an online payment to confirm — the "objednávky" the Platby page
// lists so recording that payment (confirmBookingPayment) and, if it's a
// cancelled one, sending the refund back (resolveBookingRefund, both
// admin/clients/actions.ts) happen right alongside every other kind of
// payment instead of only buried in the client's own Termíny tab. Newest
// first by when the booking was made, not when it happens — this is an
// order list, not a calendar. Deliberately includes already-resolved rows
// too (paid+confirmed, refunded) — this is the history, not just a to-do
// list (that's the dashboard's "Vyžaduje pozornost" feed, fed by
// getPendingBookingPayments/getPendingBookingRefunds instead).
export async function getBookingOrdersForProvider(
  providerId: string
): Promise<BookingOrder[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("calendar_events")
    .select(
      `id, startsAt:starts_at, createdAt:created_at, status,
       depositAmountCents:deposit_amount_cents, cashRemainderCents:cash_remainder_cents,
       paidAt:paid_at, refundCents:refund_cents, refundResolvedAt:refund_resolved_at,
       client:clients ( id, name ), serviceType:service_types ( name ),
       assignment:client_service_assignments ( currency )`
    )
    .eq("provider_id", providerId)
    .not("deposit_amount_cents", "is", null)
    .order("created_at", { ascending: false })
    .returns<
      {
        id: string;
        startsAt: string;
        createdAt: string;
        status: string;
        depositAmountCents: number;
        cashRemainderCents: number | null;
        paidAt: string | null;
        refundCents: number | null;
        refundResolvedAt: string | null;
        client: { id: string; name: string } | null;
        serviceType: { name: string } | null;
        assignment: { currency: string } | null;
      }[]
    >();

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    clientId: row.client?.id ?? null,
    clientName: row.client?.name ?? "—",
    serviceName: row.serviceType?.name ?? "Rezervace",
    startsAt: row.startsAt,
    createdAt: row.createdAt,
    status: row.status,
    currency: row.assignment?.currency ?? "CZK",
    depositAmountCents: row.depositAmountCents,
    cashRemainderCents: row.cashRemainderCents,
    paidAt: row.paidAt,
    refundCents: row.refundCents,
    refundResolvedAt: row.refundResolvedAt,
  }));
}

export type PendingAssignmentOrder = {
  id: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  priceCents: number;
  currency: string;
  units: number | null;
  validUntil: string | null;
  createdAt: string;
  // Set only for a plán bought from the public website along with its
  // required Konzultace (create_public_order, 0096 migration) — when a
  // record_service_assignments row has another row pointing at it via
  // linked_order_id, that's the Konzultace slot that came bundled with
  // this order. Null for every other kind of pending order.
  linkedKonzultaceStartsAt: string | null;
};

// Unpaid, priced assignments — a balíček/plán a client requested themselves
// through OrderPackageSheet (order_client_package, 0085 migration), or one
// the provider set up by hand (createAssignment) for a client who hasn't
// paid yet either way. Both land here the same way a booking order does:
// the Platby page is the one place to see "what's waiting to be confirmed
// paid," whichever of the two ways it started. Once recordManualPayment
// confirms one, it drops out of here and shows up in Platby za služby
// instead — no separate "resolved" list needed for these, unlike
// BookingOrder's pending/storno/history split.
//
// Explicitly excludes an assignment that createClientBooking auto-created
// for a single session (client/actions.ts, units: 1 — see the 0087
// migration) — that one already has its own calendar_events row with
// deposit_amount_cents set, and getBookingOrdersForProvider already shows
// it (with the actual date/time and the 24h countdown, which this plain
// assignment view can't). Without this exclusion the exact same unpaid
// 500 Kč shows up twice: once as "Konzultace · 13. listopadu" and
// again as a contextless "Konzultace · balíček 1×".
export async function getPendingAssignmentOrders(
  providerId: string
): Promise<PendingAssignmentOrder[]> {
  const supabase = await createClient();
  const bookingAssignmentIds = await getBookingTrackedAssignmentIds(supabase, providerId);

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select(
      `id, priceCents:price_cents, currency, units, validUntil:valid_until, createdAt:created_at,
       client:clients ( id, name ), serviceType:service_types ( name )`
    )
    .eq("provider_id", providerId)
    .eq("status", "active")
    .not("price_cents", "is", null)
    .is("paid_at", null)
    .order("created_at", { ascending: false })
    .returns<
      {
        id: string;
        priceCents: number;
        currency: string;
        units: number | null;
        validUntil: string | null;
        createdAt: string;
        client: { id: string; name: string } | null;
        serviceType: { name: string } | null;
      }[]
    >();

  if (error) throw error;

  const planIds = (data ?? []).map((row) => row.id);
  const linkedStartsAtByPlanId = new Map<string, string>();
  if (planIds.length > 0) {
    const { data: linkedRows } = await supabase
      .from("client_service_assignments")
      .select("linkedOrderId:linked_order_id, calendarEvents:calendar_events(startsAt:starts_at)")
      .in("linked_order_id", planIds)
      .returns<{ linkedOrderId: string; calendarEvents: { startsAt: string }[] }[]>();
    for (const row of linkedRows ?? []) {
      const startsAt = row.calendarEvents[0]?.startsAt;
      if (startsAt) linkedStartsAtByPlanId.set(row.linkedOrderId, startsAt);
    }
  }

  return (data ?? [])
    .filter((row) => row.client && !bookingAssignmentIds.has(row.id))
    .map((row) => ({
      id: row.id,
      clientId: row.client!.id,
      clientName: row.client!.name,
      serviceName: row.serviceType?.name ?? "Služba",
      priceCents: row.priceCents,
      linkedKonzultaceStartsAt: linkedStartsAtByPlanId.get(row.id) ?? null,
      currency: row.currency,
      units: row.units,
      validUntil: row.validUntil,
      createdAt: row.createdAt,
    }));
}

// "Kdo mi dluží peníze" — priced assignments never marked paid. Deliberately
// not sourced from `payments`: a row there only exists once something's
// actually been paid or a checkout was started, so it can't answer this on
// its own. Every status counts (not just active) — an ended/paused
// assignment that was never paid is still money the provider is owed.
// Excludes booking-tracked assignments (see getBookingTrackedAssignmentIds)
// for the same reason getPendingAssignmentOrders does — otherwise a single
// pending booking's deposit gets counted here too, on top of its own
// "Čeká na platbu" tile in Objednávky.
export async function getUnpaidAssignmentsSummary(providerId: string) {
  const supabase = await createClient();
  const bookingAssignmentIds = await getBookingTrackedAssignmentIds(supabase, providerId);

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select("id, priceCents:price_cents")
    .eq("provider_id", providerId)
    .not("price_cents", "is", null)
    .is("paid_at", null)
    .returns<{ id: string; priceCents: number }[]>();

  if (error) throw error;

  const rows = (data ?? []).filter((row) => !bookingAssignmentIds.has(row.id));
  return {
    count: rows.length,
    totalCents: rows.reduce((sum, row) => sum + row.priceCents, 0),
  };
}
