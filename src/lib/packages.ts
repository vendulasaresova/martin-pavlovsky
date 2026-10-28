import { addMonths } from "date-fns";

import { dateKeyLocal } from "@/lib/date";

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

function czechPlural(n: number, forms: [string, string, string]) {
  if (n === 1) return forms[0];
  if (n >= 2 && n <= 4) return forms[1];
  return forms[2];
}

// "2 měsíce" / "1 rok" — a balíček's valid_months (service_packages table,
// admin/services) that divides evenly into years reads as years instead of
// an awkward "12 měsíců". Shared by OrderPackageSheet, /admin/services and
// /cenik, so the three never phrase the same number three different ways.
export function formatValidityPeriod(months: number): string {
  if (months % 12 === 0) {
    const years = months / 12;
    return `${years} ${czechPlural(years, ["rok", "roky", "let"])}`;
  }
  return `${months} ${czechPlural(months, ["měsíc", "měsíce", "měsíců"])}`;
}
