// Single trainer, single hardcoded contact channel — no providers.phone
// column exists (or is needed) for a one-provider app. Shared by the public
// marketing page and the client-zone dashboard's "Napsat trenérovi" link so
// the number only lives in one place.
export const TRAINER_WHATSAPP_URL =
  "https://wa.me/420737953036?text=Ahoj%20Martine%2C%20m%C3%A1m%20z%C3%A1jem%20o%20konzultaci.";

// Labels for service_category values as used specifically in the booking
// context (admin availability blocks + the public /rezervace widget) — a
// visitor books a "Masáž", not "Regenerace", even though they're the same
// underlying category as on the pricing/services pages.
export const BOOKING_CATEGORY_LABELS: Record<
  "trenink" | "vyziva" | "regenerace",
  string
> = {
  trenink: "Trénink",
  vyziva: "Konzultace",
  regenerace: "Masáž",
};
