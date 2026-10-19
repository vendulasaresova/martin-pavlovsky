import { addMonths } from "date-fns";

import { dateKeyLocal } from "@/lib/date";

// Balíčky z ceníku (/cenik, sekce "Balíčky") — when an admin assigns one of
// these services with a matching count, the discounted package price and
// the validity date fill in on their own (createAssignment), instead of the
// plain unit price × count. Keep in sync with the /cenik price list.
export const PACKAGE_CATALOG = [
  { slug: "osobni-trenink", units: 5, priceCents: 332500, validMonths: 2 },
  { slug: "osobni-trenink", units: 10, priceCents: 630000, validMonths: 4 },
  { slug: "kontrolni-konzultace", units: 3, priceCents: 140000, validMonths: 3 },
  { slug: "kontrolni-konzultace", units: 5, priceCents: 225000, validMonths: 6 },
  { slug: "kontrolni-konzultace", units: 10, priceCents: 425000, validMonths: 12 },
] as const;

export function findCatalogPackage(slug: string, units: number) {
  return PACKAGE_CATALOG.find((pkg) => pkg.slug === slug && pkg.units === units) ?? null;
}

// "YYYY-MM-DD" of the last valid day, counted from today.
export function validUntilFromToday(months: number) {
  return dateKeyLocal(addMonths(new Date(), months));
}

// "platí do 12. 12. 2026" / "propadlo 12. 12. 2026" — the last valid day
// still counts, so a package expires only once that day is over.
export function formatValidity(validUntil: string) {
  const label = new Date(`${validUntil}T00:00:00`).toLocaleDateString("cs-CZ");
  return validUntil < dateKeyLocal(new Date())
    ? { expired: true, label: `propadlo ${label}` }
    : { expired: false, label: `platí do ${label}` };
}
