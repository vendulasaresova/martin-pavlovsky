import { useSyncExternalStore } from "react";

// Cookie consent for the public site's analytics (GA4 + Microsoft Clarity).
// Czech law (§ 89/3 ZEK) requires opt-in before any analytics cookie is set,
// so nothing that stores cookies runs until analytics === true here. Kept in
// localStorage (per browser, no server round trip) — every read/write is
// wrapped because storage can throw in private windows / with blocked site
// data, and the site has to keep working (just without analytics) then.
export type ConsentState = {
  analytics: boolean;
  v: 1;
  at: string;
};

export const CONSENT_STORAGE_KEY = "cookie-consent";
// Fired on window whenever the stored choice changes (detail: ConsentState).
export const CONSENT_CHANGE_EVENT = "consent-change";
// Fired on window to reopen the banner (footer "Nastavení cookies" link).
export const CONSENT_OPEN_EVENT = "consent-open";

// Fallback for when localStorage is unavailable, so a choice still sticks
// for the rest of this page session.
let memoryRaw: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function parse(raw: string | null): ConsentState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (parsed.v !== 1 || typeof parsed.analytics !== "boolean") return null;
    return parsed as ConsentState;
  } catch {
    return null;
  }
}

export function readConsent(): ConsentState | null {
  return parse(readRaw());
}

export function writeConsent(analytics: boolean) {
  const state: ConsentState = { analytics, v: 1, at: new Date().toISOString() };
  memoryRaw = JSON.stringify(state);
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, memoryRaw);
  } catch {}
  window.dispatchEvent(
    new CustomEvent<ConsentState>(CONSENT_CHANGE_EVENT, { detail: state })
  );
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  // Another tab of the site changed the choice.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Current choice: undefined on the server and during hydration (unknown —
// render nothing consent-dependent yet), null when the visitor hasn't
// decided, otherwise the stored state. The snapshot is the raw string so
// it's referentially stable between renders.
export function useConsent(): ConsentState | null | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribe,
    readRaw,
    () => undefined
  );
  return raw === undefined ? undefined : parse(raw);
}
