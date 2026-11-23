import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatDuration, formatNumber, formatPercent, formatRelative } from "./format";

// Newer ICU puts a narrow no-break space (U+202F) before "PM"; compare with a plain one.
const plain = (text: string) => text.replace(new RegExp("[\\u202f\\u00a0]", "g"), " ");

describe("formatNumber", () => {
  it("groups thousands and keeps at most two decimals", () => {
    expect(formatNumber(1234.5)).toBe("1,234.5");
    expect(formatNumber(0.126)).toBe("0.13");
  });
  it("compacts large counts and honors decimals", () => {
    expect(formatNumber(12_400, { compact: true })).toBe("12.4K");
    expect(formatNumber(3.14159, { decimals: 3 })).toBe("3.142");
  });
});

describe("formatPercent", () => {
  it("takes a ratio, not a percentage", () => {
    expect(formatPercent(0.532)).toBe("53%");
    expect(formatPercent(0.5326, 1)).toBe("53.3%");
    expect(formatPercent(1)).toBe("100%");
  });
});

describe("formatDuration", () => {
  it.each([
    [0, "0s"],
    [358, "0.358s"],
    [48_000, "48s"],
    [134_000, "2m 14s"],
    [1_200_000, "20m 00s"],
    [3_900_000, "1h 05m"],
  ])("%i ms → %s", (ms, text) => expect(formatDuration(ms)).toBe(text));

  it("rounds up into the next unit instead of showing 60s", () => {
    expect(formatDuration(59_600)).toBe("1m 00s");
    expect(formatDuration(3_599_600)).toBe("1h 00m");
  });
});

describe("formatDate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 25, 12, 0)); // local time, so the tests don't depend on TZ
  });
  afterEach(() => vi.useRealTimers());

  it("date always has the year", () => {
    expect(formatDate(new Date(2026, 5, 26, 14, 36))).toBe("Jun 26, 2026");
    expect(formatDate(new Date(2024, 0, 3))).toBe("Jan 3, 2024");
  });
  it("datetime leaves the year out for this year only", () => {
    expect(plain(formatDate(new Date(2026, 5, 26, 14, 36), "datetime"))).toBe("Jun 26, 2:36 PM");
    expect(plain(formatDate(new Date(2025, 5, 26, 14, 36), "datetime"))).toBe(
      "Jun 26, 2025, 2:36 PM",
    );
  });
  it("time shows only the clock", () => {
    expect(plain(formatDate(new Date(2026, 5, 26, 9, 5), "time"))).toBe("9:05 AM");
  });
  it("accepts an ISO string and a timestamp", () => {
    const local = new Date(2026, 5, 26, 14, 36);
    expect(formatDate("2026-06-26T14:36:00")).toBe("Jun 26, 2026");
    expect(formatDate(local.getTime())).toBe("Jun 26, 2026");
  });
});

describe("formatRelative", () => {
  const now = new Date(2026, 9, 25, 12, 0);
  const ago = (ms: number) => new Date(now.getTime() - ms);

  it("uses words close to now and the largest fitting unit further away", () => {
    expect(formatRelative(now, now)).toBe("this minute");
    expect(formatRelative(ago(5 * 60_000), now)).toBe("5 minutes ago");
    expect(formatRelative(ago(3 * 3_600_000), now)).toBe("3 hours ago");
    expect(formatRelative(ago(86_400_000), now)).toBe("yesterday");
    expect(formatRelative(ago(3 * 86_400_000), now)).toBe("3 days ago");
  });
  it("looks into the future for due dates", () => {
    expect(formatRelative(new Date(now.getTime() + 5 * 86_400_000), now)).toBe("in 5 days");
    expect(formatRelative(new Date(now.getTime() + 86_400_000), now)).toBe("tomorrow");
  });
});
