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

// Headline price shown on both /sluzby (as a teaser next to each service)
// and /cenik (as the full plan) — one source so the two pages can't quietly
// drift apart. Not DB-backed: these are orientační ceny, not a live catalog
// (see /cenik's own disclaimer), so a plain hand-maintained constant is
// enough.
export const SERVICE_PRICING = {
  trenink: { price: "800 Kč", unit: "/ trénink 60 min" },
  vyziva: { price: "1 900 Kč", unit: "jednorázově" },
  masaz: { price: "900 Kč", unit: "/ 60 min · 1 250 Kč / 90 min" },
} as const;

// Homepage hero capacity badge — manual, same as AvailabilityBadge's
// accepting flag, just a specific headcount instead of a generic status.
export const HERO_AVAILABILITY_LABEL = "Volná 2 místa na říjen";

// Homepage hero social-proof pill. clientsLabel is a placeholder number —
// swap for the real figure once there's a review count to report.
export const HERO_SOCIAL_PROOF = {
  avatars: ["/avatar-2.jpg", "/avatar-3.jpg", "/avatar-4.jpg", "/avatar-1.jpg"],
  clientsLabel: "120+ klientů",
};
