import { createClient } from "@/lib/supabase/server";

export type PaymentRecord = {
  id: string;
  assignmentId: string;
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

// Shared Czech labels/badge styling for payment status — used by both the
// client zone's "Historie plateb" and the admin client detail page.
export const PAYMENT_STATUS_LABEL: Record<PaymentRecord["status"], string> = {
  pending: "Čeká",
  succeeded: "Úspěšná",
  failed: "Selhala",
  canceled: "Zrušena",
};

export function paymentStatusBadgeVariant(status: PaymentRecord["status"]) {
  if (status === "succeeded") return "wine" as const;
  if (status === "failed" || status === "canceled") return "destructive" as const;
  return "outline" as const;
}

// create_client_payment() (drizzle/0026) always stamps a stripe_checkout_session_id
// (a real one later, a "mock_cs_..." one today) — a row with none never went
// through that checkout flow at all, which is exactly what recordManualPayment
// (src/app/admin/clients/actions.ts) leaves null, so its absence doubles as
// "admin recorded this by hand" without needing a dedicated source column.
export function paymentSourceLabel(
  payment: Pick<PaymentRecord, "isMock" | "stripeCheckoutSessionId">
) {
  if (!payment.stripeCheckoutSessionId) return "Ručně zaznamenáno";
  return payment.isMock ? "Stripe (mock)" : "Stripe";
}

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
    if (!latest.has(row.assignmentId)) latest.set(row.assignmentId, row);
  }
  return latest;
}

// Billing overview across every client of the given provider — sorted
// newest first. RLS (payments_select_provider) already scopes rows to the
// provider's own clients; the assignment_id list below just picks out which
// of those to fetch display labels (client + service name) for, same
// two-step shape as getLatestPaymentsByAssignment.
export async function getPaymentsForProvider(providerId: string) {
  const supabase = await createClient();

  const { data: assignmentRows, error: assignmentError } = await supabase
    .from("client_service_assignments")
    .select(
      `id, client:clients ( id, name ), serviceType:service_types ( name )`
    )
    .eq("provider_id", providerId)
    .returns<
      {
        id: string;
        client: { id: string; name: string } | null;
        serviceType: { name: string } | null;
      }[]
    >();

  if (assignmentError) throw assignmentError;

  const assignmentIds = (assignmentRows ?? []).map((a) => a.id);
  if (assignmentIds.length === 0) return [];

  const labelsByAssignment = new Map(
    (assignmentRows ?? []).map((a) => [
      a.id,
      { clientId: a.client?.id ?? null, clientName: a.client?.name ?? "—", serviceName: a.serviceType?.name ?? "—" },
    ])
  );

  const { data, error } = await supabase
    .from("payments")
    .select(PAYMENT_COLUMNS)
    .in("assignment_id", assignmentIds)
    .order("created_at", { ascending: false })
    .returns<PaymentRecord[]>();

  if (error) throw error;

  return (data ?? []).map((row) => ({
    ...row,
    ...(labelsByAssignment.get(row.assignmentId) ?? {
      clientId: null,
      clientName: "—",
      serviceName: "—",
    }),
  }));
}

// "Kdo mi dluží peníze" — priced assignments never marked paid. Deliberately
// not sourced from `payments`: a row there only exists once something's
// actually been paid or a checkout was started, so it can't answer this on
// its own. Every status counts (not just active) — an ended/paused
// assignment that was never paid is still money the provider is owed.
export async function getUnpaidAssignmentsSummary(providerId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("client_service_assignments")
    .select("priceCents:price_cents")
    .eq("provider_id", providerId)
    .not("price_cents", "is", null)
    .is("paid_at", null)
    .returns<{ priceCents: number }[]>();

  if (error) throw error;

  const rows = data ?? [];
  return {
    count: rows.length,
    totalCents: rows.reduce((sum, row) => sum + row.priceCents, 0),
  };
}
