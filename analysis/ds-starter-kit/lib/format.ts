// One way to show numbers, dates and durations across products (Patterns → Data display):
// English (US), in the runtime's time zone. Pure functions — safe in React Server Components.

const LOCALE = "en-US";

/** 1234.5 → "1,234.5"; compact: 12400 → "12.4K". */
export function formatNumber(value: number, opts: { compact?: boolean; decimals?: number } = {}) {
  return new Intl.NumberFormat(LOCALE, {
    notation: opts.compact ? "compact" : "standard",
    maximumFractionDigits: opts.decimals ?? (opts.compact ? 1 : 2),
  }).format(value);
}

/** 0.532 → "53%"; with decimals: 0.5326 → "53.3%". Input is a ratio (0–1). */
export function formatPercent(ratio: number, decimals = 0) {
  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(ratio);
}

/**
 * Dates:
 * - "date"     → "Jun 26, 2026"   (tables, metadata)
 * - "datetime" → "Jun 26, 2:36 PM" (run starts; year added when not this year)
 * - "time"     → "2:36 PM"
 */
export function formatDate(
  value: Date | string | number,
  style: "date" | "datetime" | "time" = "date",
) {
  const date = new Date(value);
  const year = (d: Date) => new Intl.DateTimeFormat(LOCALE, { year: "numeric" }).format(d);
  const thisYear = year(date) === year(new Date());
  const options: Intl.DateTimeFormatOptions =
    style === "time"
      ? { hour: "numeric", minute: "2-digit" }
      : style === "datetime"
        ? {
            month: "short",
            day: "numeric",
            ...(thisYear ? {} : { year: "numeric" }),
            hour: "numeric",
            minute: "2-digit",
          }
        : { month: "short", day: "numeric", year: "numeric" };
  return new Intl.DateTimeFormat(LOCALE, options).format(date);
}

/** "3 days ago", "in 5 days", "yesterday" — for recent activity and due dates. */
export function formatRelative(value: Date | string | number, now: Date = new Date()) {
  const diff = new Date(value).getTime() - now.getTime();
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000_000],
    ["month", 2_592_000_000],
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
  ];
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  for (const [unit, ms] of units) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return rtf.format(0, "minute");
}

/** Milliseconds → "48s", "2m 14s", "20m 00s", "1h 05m". Sub-second: "0.358s". */
export function formatDuration(ms: number) {
  if (ms < 1000) return `${(ms / 1000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "")}s`;
  const total = Math.round(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h) return `${h}h ${pad(m)}m`;
  if (m) return `${m}m ${pad(s)}s`;
  return `${s}s`;
}
