// Dárkové poukazy: shared bits for admin, the public /poukaz pages and the
// printed voucher. The life of a voucher is described in the 0102 migration.

import { SITE_URL } from "@/lib/constants";

// A voucher is valid this long from the day it is paid/activated.
export const GIFT_VOUCHER_VALID_MONTHS = 12;

// Stored statuses plus "expired" (an active voucher past valid_until), which
// is derived, never stored.
export type GiftVoucherStatus =
  | "inactive"
  | "pending_payment"
  | "active"
  | "redeemed"
  | "cancelled"
  | "expired";

export const GIFT_VOUCHER_STATUS_LABELS: Record<GiftVoucherStatus, string> = {
  inactive: "Neprodaný",
  pending_payment: "Čeká na platbu",
  active: "Aktivní",
  redeemed: "Uplatněný",
  cancelled: "Zrušený",
  expired: "Propadlý",
};

export function effectiveVoucherStatus(
  status: Exclude<GiftVoucherStatus, "expired">,
  validUntil: string | null,
  today: string
): GiftVoucherStatus {
  if (status === "active" && validUntil && validUntil < today) return "expired";
  return status;
}

// „č. 042“ — the running number Martin keeps in his own records.
export function formatVoucherSerial(serial: number) {
  return `č. ${String(serial).padStart(3, "0")}`;
}

// The page a voucher's QR code opens.
export function voucherUrl(code: string) {
  return `${SITE_URL}/poukaz/${encodeURIComponent(code)}`;
}

// What a visitor typed → the stored form, for the URL (/poukaz/MP-26-7KQ4).
// The database matches loosely anyway (gift_voucher_code_key); this only
// keeps the address tidy. The suffix is 4 characters from the app's own
// generator, 5 on the vouchers printed outside it (MP-26-96KD2).
export function normalizeVoucherCode(input: string) {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = compact.match(/^MP(\d{2})([A-Z0-9]{4,6})$/);
  return match ? `MP-${match[1]}-${match[2]}` : input.trim().toUpperCase();
}

// A code in the MP-26-XXXX(X) shape, after normalizeVoucherCode.
export function isVoucherCode(code: string) {
  return /^MP-\d{2}-[A-Z0-9]{4,6}$/.test(code);
}

// "2027-06-30" → „30. 6. 2027“
export function formatVoucherDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${d}. ${m}. ${y}`;
}

// Activation date + GIFT_VOUCHER_VALID_MONTHS, as "YYYY-MM-DD".
export function voucherValidUntil(from: Date = new Date()) {
  const d = new Date(from);
  d.setMonth(d.getMonth() + GIFT_VOUCHER_VALID_MONTHS);
  return d.toLocaleDateString("en-CA");
}

// Services a voucher can be for: ones that can be redeemed by booking a
// slot, i.e. a paid session with its own length (masáž, trénink,
// konzultace) or a plan, which books its úvodní konzultace. Úvodní setkání
// (free) and InBody (no slot of its own) are left out. Same rule as
// buy_gift_voucher in the 0102 migration.
export function isVoucherService(service: { priceCents: number; slug: string; durationMinutes: number | null }) {
  if (service.priceCents <= 0) return false;
  return (
    service.durationMinutes != null ||
    service.slug.startsWith("nutricni-plan") ||
    service.slug === "trenink-plan"
  );
}

// What a voucher for this service costs: a plan (no duration of its own)
// includes its úvodní konzultace, priced like a web order (plan +
// konzultace). Same rule as buy_gift_voucher (0103 migration).
export function voucherPriceCents(
  service: { priceCents: number; durationMinutes: number | null },
  konzultacePriceCents: number
) {
  return service.priceCents + (service.durationMinutes == null ? konzultacePriceCents : 0);
}
