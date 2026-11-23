import { createHmac, timingSafeEqual } from "node:crypto";

import { emailSiteUrl } from "@/lib/email/send";
import { supabaseSecretKey } from "@/lib/env";

// The "Založit přístup" button in an order e-mail: a link signed for that
// one e-mail address, so a click from the inbox goes straight to setting a
// password instead of asking for the e-mail again (/zalozit-pristup). The
// e-mail itself is the proof the address is the orderer's, the same proof a
// Supabase invite relies on.
//
// Deliberately not a Supabase invite token in the e-mail: those are single
// use and get consumed by mail scanners that open links ahead of the client
// (Outlook Safe Links), they expire in 48 h, and generating one creates an
// auth user for every orderer. This link only opens a page; the account is
// claimed when the client presses the button there (claimAccessFromLink).
//
// Server-only: signed with a key derived from SUPABASE_SECRET_KEY.

const VALID_DAYS = 30;

function sign(email: string, expiresAt: number) {
  const key = createHmac("sha256", supabaseSecretKey()).update("client-access-link").digest();
  return createHmac("sha256", key).update(`${email.toLowerCase()}\n${expiresAt}`).digest("base64url");
}

export function clientAccessLinkUrl(email: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + VALID_DAYS * 24 * 60 * 60;
  const params = new URLSearchParams({ e: email, x: String(expiresAt), s: sign(email, expiresAt) });
  return `${emailSiteUrl()}/zalozit-pristup/odkaz?${params}`;
}

export type AccessLinkCheck =
  | { ok: true; email: string }
  | { ok: false; reason: "invalid" | "expired"; email: string | null };

export function verifyClientAccessLink(params: {
  e?: string | null;
  x?: string | null;
  s?: string | null;
}): AccessLinkCheck {
  const email = params.e?.trim() || null;
  const expiresAt = Number(params.x);
  if (!email || !params.s || !Number.isInteger(expiresAt)) {
    return { ok: false, reason: "invalid", email };
  }

  const expected = Buffer.from(sign(email, expiresAt));
  const given = Buffer.from(params.s);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, reason: "invalid", email };
  }
  if (expiresAt < Date.now() / 1000) return { ok: false, reason: "expired", email };

  return { ok: true, email };
}

// Where a bad or expired link sends the client: the plain request form,
// e-mail prefilled, so a fresh link is one click away.
export function accessLinkFallbackPath(check: Extract<AccessLinkCheck, { ok: false }>) {
  const params = new URLSearchParams({
    error:
      check.reason === "expired"
        ? "Odkaz z e-mailu už vypršel. Pošli si nový, přijde ti hned."
        : "Odkaz z e-mailu není platný. Pošli si nový.",
  });
  if (check.email) params.set("email", check.email);
  return `/zalozit-pristup?${params}`;
}
