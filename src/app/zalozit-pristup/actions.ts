"use server";

import { redirect } from "next/navigation";

import { accessLinkFallbackPath, verifyClientAccessLink } from "@/lib/client-access-link";
import { usableSalutation } from "@/lib/salutation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Lets a client who already exists as a clients row (from a booking/order,
// or one the admin typed in by hand) send themselves the exact same invite
// e-mail inviteClient (admin/clients/actions.ts) would — no provider
// session needed, createAdminClient does the privileged lookup/invite
// instead. Always ends the same way regardless of whether a match was
// found, so this can't be used to probe which e-mails are clients (same
// non-disclosure shape as zapomenute-heslo's own action).
//
// Deliberately does NOT create a clients row that doesn't already exist —
// self-service only reaches this form by name, not by nothing: this app
// still doesn't want anonymous open registration (see login/page.tsx's own
// comment on why), just a faster path in for someone it already knows
// about.
export async function requestClientAccess(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    redirect(`/zalozit-pristup?error=${encodeURIComponent("Vyplňte e-mail.")}`);
  }

  await sendClientAccessInvite(email);
  redirect("/zalozit-pristup?sent=1");
}

// The same request straight from the public order confirmation
// (PublicOrderSheet's "Poslat odkaz" button) — the e-mail was just typed
// into the order, so there's no form to re-fill and no page to go to; the
// sheet just swaps the button for a "check your inbox" note. Same
// non-disclosure: resolves the same way whether or not anything was sent.
// The password itself still can't be set right there — the e-mail link is
// the only proof the address is really the orderer's (anyone can place an
// order under someone else's e-mail).
export async function sendAccessLinkAfterOrder(email: string) {
  const trimmed = email.trim();
  if (trimmed) await sendClientAccessInvite(trimmed);
}

async function sendClientAccessInvite(email: string) {
  const admin = createAdminClient();

  const { data: client } = await admin
    .from("clients")
    .select("id, salutation, authUserId:auth_user_id")
    .eq("email", email)
    .maybeSingle<{ id: string; salutation: string | null; authUserId: string | null }>();

  if (!client || client.authUserId) return;

  // The saved oslovení, if Martin confirmed one before; „Ahoj,“ otherwise.
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { salutation: usableSalutation(client.salutation) },
  });

  // Already has an auth account under this e-mail from some other role,
  // or a fluke — either way, nothing left to do; the caller still shows
  // its usual generic confirmation.
  if (inviteError) return;

  await admin
    .from("clients")
    .update({
      invited_at: new Date().toISOString(),
      self_requested_at: new Date().toISOString(),
    })
    .eq("id", client.id);
}

// The button on /zalozit-pristup/odkaz (the signed link from an order
// e-mail). Does what accepting an invite does in /auth/confirm, but without
// the client waiting for a second e-mail: mints the invite token server-side
// (generateLink sends nothing), verifies it into a session right here, claims
// the clients row and lands on /client/set-password.
export async function claimAccessFromLink(formData: FormData) {
  const check = verifyClientAccessLink({
    e: String(formData.get("e") ?? ""),
    x: String(formData.get("x") ?? ""),
    s: String(formData.get("s") ?? ""),
  });
  if (!check.ok) redirect(accessLinkFallbackPath(check));

  const email = check.email;
  const admin = createAdminClient();
  const { data: client } = await admin
    .from("clients")
    .select("id, salutation, authUserId:auth_user_id")
    .eq("email", email)
    .maybeSingle<{ id: string; salutation: string | null; authUserId: string | null }>();

  if (!client) redirect(`/zalozit-pristup?${new URLSearchParams({ email })}`);
  if (client.authUserId) {
    redirect(`/login?${new URLSearchParams({ error: "Účet už máš, stačí se přihlásit." })}`);
  }

  // A first-timer gets an invite. Someone already invited but who never
  // finished (an auth user exists, unconfirmed) gets a magic link to the
  // same user instead, since a second invite for an existing user is
  // refused. A confirmed auth user under this e-mail belongs to someone who
  // can already sign in (or to another role): never sign in as them here.
  let tokenHash: string;
  let type: "invite" | "magiclink" = "invite";
  const invite = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: { data: { salutation: usableSalutation(client.salutation) } },
  });
  if (!invite.error) {
    tokenHash = invite.data.properties.hashed_token;
  } else {
    const magic = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (magic.error) {
      redirect(`/zalozit-pristup?${new URLSearchParams({ email, error: "Přístup se nepodařilo založit. Pošli si odkaz znovu." })}`);
    }
    if (magic.data.user.email_confirmed_at) {
      redirect(`/login?${new URLSearchParams({ error: "S tímhle e-mailem už účet existuje, přihlas se." })}`);
    }
    tokenHash = magic.data.properties.hashed_token;
    type = "magiclink";
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (verifyError) {
    redirect(`/zalozit-pristup?${new URLSearchParams({ email, error: "Přístup se nepodařilo založit. Pošli si odkaz znovu." })}`);
  }

  const { error: claimError } = await supabase.rpc("claim_client_account");
  if (claimError) {
    redirect(`/login?${new URLSearchParams({ error: "Pozvánku se nepodařilo spárovat s účtem." })}`);
  }

  // Same bookkeeping as a self-requested invite, so the admin dashboard's
  // "someone signed themselves up" item fires (getRecentSelfClaims).
  const now = new Date().toISOString();
  await admin.from("clients").update({ invited_at: now, self_requested_at: now }).eq("id", client.id);

  redirect("/client/set-password");
}
