import type { PaymentRecord } from "@/lib/db/queries/payments";

// Kept in a plain module rather than only in lib/db/queries/payments.ts —
// that file pulls in the server-only Supabase client (next/headers), so a
// "use client" component importing a real (non-type) export from it, like
// this function, drags that whole dependency chain into the client bundle
// and Next.js refuses to build. Same reasoning as lib/training-sets.ts.
// Re-exported from payments.ts too, so Server Components can keep importing
// it from there.
//
// create_client_payment() (drizzle/0026) always stamps a
// stripe_checkout_session_id (a real one later, a "mock_cs_..." one today) —
// a row with none never went through that checkout flow at all, which is
// exactly what recordManualPayment (src/app/admin/clients/actions.ts) leaves
// null, so its absence doubles as "admin recorded this by hand" without
// needing a dedicated source column.
export function paymentSourceLabel(
  payment: Pick<PaymentRecord, "isMock" | "stripeCheckoutSessionId">
) {
  if (!payment.stripeCheckoutSessionId) return "Ručně zaznamenáno";
  return payment.isMock ? "Stripe (mock)" : "Stripe";
}
