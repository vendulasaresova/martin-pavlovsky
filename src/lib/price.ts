// One way to show money across the app: "4 250 Kč". Prices are stored in cents (haléře) with
// a currency code; CZK reads as "Kč" everywhere (it used to be "CZK" in some places, "Kč" in
// others). Plain module, safe in Server and Client Components.
const SYMBOL: Record<string, string> = { CZK: "Kč" };

export function formatPrice(cents: number, currency?: string): string;
export function formatPrice(cents: number | null, currency?: string): string | null;
export function formatPrice(cents: number | null, currency = "CZK") {
  if (cents === null) return null;
  return `${(cents / 100).toLocaleString("cs-CZ")} ${SYMBOL[currency] ?? currency}`;
}
