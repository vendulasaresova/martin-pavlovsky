// Canonical public origin (www; the bare domain 308-redirects here on
// Vercel). Base for metadataBase, canonical URLs, sitemap and JSON-LD.
export const SITE_URL = "https://www.martinpavlovsky.cz";

// Single trainer, single hardcoded contact channel — no providers.phone
// column exists (or is needed) for a one-provider app. Shared by the public
// marketing page and the client-zone dashboard's "Napsat trenérovi" link so
// the number only lives in one place.
export const TRAINER_WHATSAPP_URL =
  "https://wa.me/420777433587?text=Ahoj%20Martine%2C%20r%C3%A1d%2Fa%20bych%20se%20domluvil%2Fa%20na%20%C3%BAvodn%C3%ADm%20setk%C3%A1n%C3%AD.";

// Same number, prefilled for a massage — /rezervace?sluzba=masaz offers it
// when no massage slots are open, instead of the intro call.
export const TRAINER_WHATSAPP_MASSAGE_URL =
  "https://wa.me/420777433587?text=Ahoj%20Martine%2C%20r%C3%A1d%2Fa%20bych%20se%20objednal%2Fa%20na%20mas%C3%A1%C5%BE.";

export const TRAINER_PHONE_HREF = "tel:+420777433587";
export const TRAINER_PHONE_LABEL = "777 433 587";

// Labels for service_category values as used specifically in the booking
// context (admin availability blocks + the public /rezervace widget) — a
// visitor books a "Masáž", not "Regenerace", even though they're the same
// underlying category as on the pricing/services pages. "vyziva" reads as
// "Výživa" rather than "Konzultace" — the category covers more than just
// konzultace (Nutriční plán too), so the broader label fits every service
// in it, not just the most common one.
export const BOOKING_CATEGORY_LABELS: Record<
  "trenink" | "vyziva" | "regenerace" | "kineziotejping",
  string
> = {
  trenink: "Trénink",
  vyziva: "Výživa",
  regenerace: "Masáž",
  kineziotejping: "Kineziotejping",
};

// Headline price shown on both /sluzby (as a teaser next to each service)
// and /cenik (as the full plan) — one source so the two pages can't quietly
// drift apart. Not DB-backed: fixed marketing prices, not a live catalog,
// so a plain hand-maintained constant is enough.
export const SERVICE_PRICING = {
  trenink: { price: "700 Kč", unit: "/ trénink cca 75 min" },
  vyziva: { price: "2 990 Kč", unit: "+ konzultace 500 Kč" },
  masaz: { price: "500 Kč", unit: "/ 30 min · 900 Kč / 60 min · 1 200 Kč / 90 min" },
} as const;

// Homepage hero capacity badge — manual, same as AvailabilityBadge's
// accepting flag, just a specific headcount instead of a generic status.
export const HERO_AVAILABILITY_LABEL = "Nabírám nové klienty";

// Cookie set by the dashboard's "Nejbližší volné termíny" card "Teď ne"
// button (slot-reminder-card.tsx); while present, client/page.tsx shows the
// plain empty-schedule card instead. Lives here, not in that client
// component, so the server page can read the plain string.
export const SLOT_REMINDER_SNOOZE_COOKIE = "slot_reminder_snoozed";

// A nutrition plan's úvodní konzultace (Nutriční plán, Balíček Výživa) can't
// be booked sooner than this from the website: the client fills in the
// vstupní dotazník (anamnéza) first, at least 24 h ahead, and this leaves
// them room to do it. Enforced in the order sheet's calendar and again in
// createPublicOrder (app/actions.ts).
export const INTAKE_LEAD_HOURS = 48;
