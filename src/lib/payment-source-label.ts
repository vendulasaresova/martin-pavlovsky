import type { PaymentRecord } from "@/lib/db/queries/payments";
import type { Status } from "@/design-system/molecules/status-badge";

// Kept in a plain module rather than only in lib/db/queries/payments.ts —
// that file pulls in the server-only Supabase client (next/headers), so a
// "use client" component importing a real (non-type) export from it, like
// these, drags that whole dependency chain into the client bundle and
// Next.js refuses to build. Same reasoning as lib/training-sets.ts.
// Re-exported from payments.ts too, so Server Components can keep importing
// them from there.
//
// (This used to also export paymentSourceLabel(), distinguishing a payment
// recorded by hand from one that went through the old mock Stripe checkout
// — that flow is gone (see Wave 1 of the QR payment work), so every payment
// is "Ručně zaznamenáno" now and the label stopped saying anything useful.
// Removed rather than kept around unused.)

// Shared Czech labels and StatusBadge mapping for payment status — used by both the
// client zone's "Historie plateb" and the admin payments/client detail pages.
export const PAYMENT_STATUS_LABEL: Record<PaymentRecord["status"], string> = {
  pending: "Čeká",
  succeeded: "Úspěšná",
  failed: "Selhala",
  canceled: "Zrušena",
};

// Which StatusBadge each payment status shows (label stays PAYMENT_STATUS_LABEL,
// feminine for "platba").
export const PAYMENT_STATUS = {
  pending: "pending",
  succeeded: "paid",
  failed: "failed",
  canceled: "cancelled",
} as const satisfies Record<PaymentRecord["status"], Status>;
