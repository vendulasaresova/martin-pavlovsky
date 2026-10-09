// Custom analytics events for the public site. Safe to call from anywhere:
// it's a no-op unless the GA4 / Clarity scripts are actually on the page
// (they're only loaded by src/components/site/analytics.tsx inside the
// marketing layout, and Clarity only after consent). Never pass personal
// data (name, e-mail, phone) in params.
type Gtag = (...args: unknown[]) => void;
type Clarity = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: Gtag;
    clarity?: Clarity;
    dataLayer?: unknown[];
  }
}

export type AnalyticsEvent =
  | "booking_start"
  | "booking_slot_select"
  | "booking_submit"
  | "booking_error"
  | "lecture_register"
  | "lecture_error"
  | "voucher_request_submit"
  | "voucher_request_error"
  | "contact_click"
  | "cta_click";

export function track(
  name: AnalyticsEvent,
  params: Record<string, string | number | boolean | undefined> = {}
) {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", name, params);
    // Clarity custom events take no params — the name is enough to filter
    // recordings ("show me sessions where booking_error happened").
    window.clarity?.("event", name);
  } catch {
    // Analytics must never break the page.
  }
}
